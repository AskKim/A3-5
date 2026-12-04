# append-only, oldest first. Never rewrite past entries.
# Agents: read this before starting work; append an entry when you finish.
# Format updated 2026-11-28. Entries below predate Status/Rejected; do not backfill them.
# Long prose is clipped here (`LEDGER_PROSE_LIMITS`); the registry and the recovery JSON keep it whole.
# New entries are generated from the registry — add the entry, then run `npm run regen:ledgers` —
# and land at the bottom, after the last existing entry, in this shape:
#
#   ## YYYY-MM-DD — short imperative title
#   Id:         IMP-NNN (keeps the id grep-able under a dated heading)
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

## Logged Improvements (588)

### IMP-001: Backup Freshness Tracking, Reminders & Clean Human-Readable Exports

Why:        Add backup reminders and timestamps where necessary, place backup buttons prominently, and keep backups clean and human-readable.
Changed:    `src/domain/backupStatus.ts`, `src/domain/syncAndExports.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-002: Timestamped Pre-Removal Safety Backups & Non-Testing Record Purge

Why:        Provide collision-free timestamped backups before removing a species or clearing non-testing entries in case corruption caused the reset.
Changed:    `src/domain/sampleData.ts`, `src/domain/syncAndExports.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/SpeciesDashboardScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-003: Decluttered Home Species Cards with Targeted Alerts & Arriving-Babies Indicator

Why:        Keep Home species cards focused strictly on navigation, sorting, due/overdue task actionability, and upcoming births.
Changed:    `src/domain/models.ts`, `src/domain/alerts.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/HomeSpeciesScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-004: Optional Default Species Naming Prefix with Delimiter-Aware Override

Why:        Save repetitive typing for rabbitry/herd prefixes without double-prefixing or blocking custom names.
Changed:    `src/domain/models.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-005: Species Hub Management Relocation, Cross-Species Migration Modal & Herd Pagination

Why:        Move heavy destructive & migration controls into each species hub and support safe family-linked cross-species moves.
Changed:    `src/domain/speciesMigration.ts`, `src/components/SpeciesMigrationModal.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-006: Archive-Aware Herd Status & Importer Normalization

Why:        Ensure historical/inactive imported stock stays archived cleanly for pedigrees without triggering active barn tasks.
Changed:    `src/domain/models.ts`, `src/domain/importers/herdBossImporter.ts`, `src/domain/syncAndExports.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-007: Mobile Chrome Crash Prevention, Cycle-Guarded COI & Batch Storage Writes

Why:        Fix repeated Chrome Android tab crashes before/during app startup and keep pedigree/bulk operations fast under tight mobile RAM.
Changed:    `vite.config.ts`, `src/main.tsx`, `src/domain/pedigreeCalculator.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-008: Hardcoded Root Base Path & Disabled Dev HMR Config + GitHub Actions CI

Why:        Automatically verify all domain tests, lint, improvements, and PWA builds on every push with `/` and disabled dev HMR hardcoded so AI Studio never prompts for env vars.
Changed:    `vite.config.ts`, `.env.example`, `.github/workflows/ci.yml`, `package.json`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-009: Crash Error Boundary, Persistent Crash Log & DB Health Self-Repair

Why:        Diagnose and recover from browser/storage failures on mobile without losing breeder data.
Changed:    `src/components/CrashErrorBoundary.tsx`, `src/storage/crashLogger.ts`, `src/domain/dataHealthCheck.ts`, `src/domain/supportBundle.ts`, `src/storage/storageProtection.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-010: Offline Delta Sync Outbox, Conflict Log & Complete ZIP Photo Archive

Why:        Enable multi-device barn sync and complete archival exports containing both records and photos.
Changed:    `src/domain/syncOutbox.ts`, `src/storage/localSyncChannels.ts`, `src/domain/backupArchive.ts`, `src/components/ImportExportHubScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-011: Durable App Improvement Registry & GitHub-Overwrite Drift Verifier

Why:        Log every improvement in a durable, exportable system so a future GitHub sync wiping files can be detected and put back accurately.
Changed:    `src/domain/improvementRegistry.ts`, `scripts/verify-improvements.ts`, `IMPROVEMENTS.md`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/domain/__tests__/improvementRegistry.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-012: Startup Self-Healing, Lazy Firebase Auth Guard & Corrective Action Logging

Why:        Auto-fix any initial loading or crash errors on startup and log every corrective action for debugging.
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/storage/webSqliteAdapter.ts`, `src/utils/googleCalendarClient.ts`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-013: Mobile Memory Hardening, Accessibility & Universal Pedigree Importer

Why:        Optimize memory for mobile-first usage, improve cross-device accessibility, and import heterogeneous pedigree files gracefully without crashing.
Changed:    `src/domain/importers/universalPedigreeImporter.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/domain/importers/registry.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/dataHealthCheck.ts`, `src/components/ExternalImporterPanel.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-014: Species Tattoo/Sex Conflict Guardrails, Override & Import Conflict Alerts

Why:        Catch duplicate within-species IDs and parent sex mismatches, discourage accidental duplicate tattoos with an explicit override, never hard-block imports on conflicts, and let breeders locate or ignore soft warnings.
Changed:    `src/domain/animalConflicts.ts`, `src/domain/dataHealthCheck.ts`, `src/components/AnimalEditorModal.tsx`, `src/components/breeding/PairingLoggerSection.tsx`, `src/components/breeding/GeneticsBreakdownSection.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/breeding/LitterOutcomeModal.tsx`, `src/components/breeding/useBreedingBindings.tsx`, `src/components/HerdScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/domain/__tests__/animalConflictsAndHealth.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-015: 5-Tier Device Capability Detection & Adaptive Memory Cautions

Why:        Detect constrained mobile devices early, warn users appropriately by hardware tier, and keep Tier 1–2 cautions impossible to accidentally hide permanently.
Changed:    `src/domain/deviceCapability.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/components/DeviceCapabilityCard.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx`, `src/App.tsx`, `src/domain/__tests__/deviceCapability.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-016: Route-Level Code Splitting with Retry & Chunk Error Boundary

Why:        Reduce startup JS bundle size and memory pressure by lazy-loading secondary screens without breaking offline or stale-chunk recovery.
Changed:    `src/utils/lazyRoute.tsx`, `src/App.tsx`, `src/utils/__tests__/lazyRoute.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-017: On-Demand Full-Resolution Photo Hydration & Off-Thread `.ZIP`/Import Worker

Why:        Eliminate heavy base64 photo retention and UI-thread freezes during large `.ZIP` backups and external pedigree imports on mobile devices.
Changed:    `src/storage/photoHydration.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/AnimalPhotoGallery.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/storage/__tests__/photoHydrationAndWorker.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-018: Hybrid OPFS Storage Vault, Archived Herds, Wiped-Storage Recovery & IDB Migration Guard

Why:        Isolate temporary exports in OPFS /tmp, unify automated + manual backup vaults in OPFS /backups with IDB fallback, offload Sold/Deceased stock to OPFS /archives while preserving ancestor pedigree stubs, pause on wiped browser storage with…
Changed:    `src/domain/backupVault.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/ArchivedHerdsModal.tsx`, `src/components/WipedStorageRecoveryModal.tsx`, `src/App.tsx`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/__tests__/opfsStorage.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-019: ES2018 Compatibility Build, Crash-Loop Circuit Breaker, Manual SW Update & Graceful Fallbacks

Why:        Support 2018+ browsers gracefully without polyfill bloat, break reload/crash loops cleanly, defer PWA updates while editing, offer low-memory DB-only exports, and keep unavailable controls visible with explanation text.
Changed:    `tsconfig.json`, `vite.config.ts`, `index.html`, `public/boot/guard.js`, `src/main.tsx`, `src/utils/es2018Shims.ts`, `src/storage/pwaUpdateManager.ts`, `src/domain/deviceCapability.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/utils/webFileActions.ts`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-020: Mobile Background Freeze Pause/Resume, Double-Submit Guards & Async Error Toast

Why:        Prevent mid-batch IndexedDB corruption on iOS/Android background freeze, stop rapid-tap duplicate submits while holding unsaved form notes on write failures, and surface gentle non-blocking recovery toasts for uncaught async errors.
Changed:    `src/storage/backgroundFreezeCoordinator.ts`, `src/storage/crashLogger.ts`, `src/storage/localSyncChannels.ts`, `src/utils/useAsyncSubmitLock.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/AsyncErrorToastHost.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/breeding/PairingLoggerSection.tsx`, `src/components/breeding/GeneticsBreakdownSection.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/breeding/LitterOutcomeModal.tsx`, `src/components/breeding/useBreedingBindings.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/SpeciesEditorModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/App.tsx`, `src/utils/__tests__/asyncSubmitLock.test.ts`, `src/storage/__tests__/backgroundFreezeAndToast.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-021: ARIA Combobox Navigation, Reports/Settings Shortcuts, Focus Polish & rAF Observer Optimization

Why:        Restore and strengthen keyboard shortcuts, tab stops, ARIA combobox navigation, and focus indicators while cleaning up minor export and DOM observer inefficiencies.
Changed:    `src/utils/comboboxNav.ts`, `src/utils/__tests__/comboboxNav.test.ts`, `src/components/CarrierTraitCombobox.tsx`, `src/components/SearchableParentPicker.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx`, `src/App.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/AnimalPhotoGallery.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesMemoScreen.tsx`, `src/domain/syncAndExports.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-022: Virtualized Pedigree Branch Loading, PWA Update Governor, Offline Probe & Upgrade Gate

Why:        Keep pedigree SVG/DOM light on mobile devices, prevent unwanted or revoked app-shell reloads during active barn sessions, separate app offline holding from device Airplane Mode, and require verified backups on multi-version schema jumps.
Changed:    `src/domain/pedigreeCalculator.ts`, `src/domain/upgradeGate.ts`, `src/domain/backupVault.ts`, `src/components/PedigreeScreen.tsx`, `src/storage/pwaUpdateManager.ts`, `src/storage/storageProtection.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `public/version.json`, `public/status.json`, `vite.config.ts`, `src/domain/__tests__/upgradeGate.test.ts`, `src/domain/__tests__/pedigreeCalculator.test.ts`, `src/storage/__tests__/es2018AndPwaUpdate.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-023: Storage Pruning, Pre-Restore Archive Inspector, Clock-Skew Compensation, Monotonic _rev & Encrypted Backups

Why:        Prevent runaway photo quota growth, inspect backups for species/conflicts before committing restores, protect multi-device sync order against wrong or rewound clocks, avoid duplicate Google Calendar events, and offer opt-in passphrase…
Changed:    `src/domain/photoMaintenance.ts`, `src/domain/archiveInspector.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncOutbox.ts`, `src/domain/calendarExport.ts`, `src/domain/models.ts`, `src/domain/inputSanitization.ts`, `src/storage/passphraseCrypto.ts`, `src/storage/storageProtection.ts`, `src/storage/localSyncChannels.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/webImageOptimizer.ts`, `src/storage/webSqliteAdapter.ts`, `src/utils/googleCalendarClient.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/stageBResilience.test.ts`, `src/storage/__tests__/passphraseAndClockSkew.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-024: Active Medication Withdrawal Countdown & Livestock Safety Alerts

Why:        Surface active care-log withdrawal periods on Herd cards and Home alerts and trigger soft confirmation warnings before marking an animal under active withdrawal for sale, meat/cull processing, or show exhibition.
Changed:    `src/domain/alerts.ts`, `src/domain/__tests__/alerts.test.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-025: Sync Outbox Alignment, Metadata-Only Photo Sync & Reset State Cleanup

Why:        Align Folder/Delta Sync outbox mutations for photo actions and cross-species migrations while guaranteeing stale P2P sync queues, conflict logs, and backup reminders never leak across factory resets or full Replace restores.
Changed:    `src/domain/syncOutbox.ts`, `src/domain/speciesMigration.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/AnimalPhotoGallery.tsx`, `src/components/HerdScreen.tsx`, `src/domain/__tests__/stageBResilience.test.ts`, `src/storage/__tests__/crossTabLockAndReload.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-026: Clock-Skew Consistency & Archive Export Double-Tap Locks

Why:        Enforce clock-skew compensation consistently across upgrade checks and Settings timestamps while eliminating the <16ms double-tap race on heavy archive and backup exports.
Changed:    `src/domain/upgradeGate.ts`, `src/storage/pwaUpdateManager.ts`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/storage/__tests__/passphraseAndClockSkew.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-027: True Lazy 2–3 Gen SQLite/OPFS Pedigree Fetching & ES2018 Windowed List Virtualization

Why:        Reduce mobile RAM and DOM overhead by fetching Gen 4+ / archived pedigree ancestors lazily from SQLite/OPFS and virtualizing large Breeding, Herd, and Reports lists.
Changed:    `src/utils/useVirtualWindow.ts`, `src/utils/__tests__/virtualWindow.test.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/__tests__/pedigreeLazyFetch.test.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/__tests__/pedigreeCalculator.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/breeding/PairingLoggerSection.tsx`, `src/components/breeding/GeneticsBreakdownSection.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/breeding/LitterOutcomeModal.tsx`, `src/components/breeding/useBreedingBindings.tsx`, `src/components/HerdScreen.tsx`, `src/components/ReportsScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-028: Cage / Pen Capacity Warnings & Quick Occupant Assignment

Why:        Compare current animal occupants against CageLocation.capacity (e.g., 3/2 over capacity), allow one-click occupant assignment from housing cards, and warn before exceeding capacity.
Changed:    `src/domain/alerts.ts`, `src/domain/binder.ts`, `src/domain/binderSections.ts`, `src/domain/__tests__/alerts.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/HomeSpeciesScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-029: Breeding Lab & Master Task List Refinements (Post-Birth Recalculation, Quick Checkoffs & Breed Overrides)

Why:        Recalculate post-birth tasks to the actual birth date when births arrive early or late, support one-click Palpation/Birth Check checkoffs with automatic Missed task cleanup, and allow optional per-breed gestation/weaning/milestone…
Changed:    `src/domain/models.ts`, `src/domain/taskMaster.ts`, `src/domain/__tests__/taskMaster.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SpeciesEditorModal.tsx`, `src/components/breeding/PairingLoggerSection.tsx`, `src/components/breeding/GeneticsBreakdownSection.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/breeding/LitterOutcomeModal.tsx`, `src/components/breeding/useBreedingBindings.tsx`, `src/components/SpeciesDashboardScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-030: Consolidated Import/Export Hub & Extensible Non-Native Exporter Registry

Why:        Consolidate all backup, native restore, multi-worker sync, external importer, and non-native exporter tools into a clean 3-section Import/Export Hub page integrated into navigation and Settings.
Changed:    `src/domain/exporters/exporterTypes.ts`, `src/domain/exporters/registry.ts`, `src/domain/__tests__/exportersRegistry.test.ts`, `src/components/ImportExportHubScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-031: Interactive CSV Column Mapper, Starter Template & Unlinked Parent Preview

Why:        Provide a one-click Starter CSV Template download, interactive column-mapping preview for spreadsheets, and pre-import highlighting for unresolved Sire/Dam links on non-HerdBoss CSV imports.
Changed:    `src/domain/importers/importerTypes.ts`, `src/domain/importers/csvStarterTemplate.ts`, `src/domain/importers/csvColumnMapper.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/components/ExternalImporterPanel.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-032: Low-RAM Export Streaming & Full OPFS /tmp Staging

Why:        Route all printable/shareable exports (including <512 KB .HTM pedigrees and cage cards) through OPFS /tmp with immediate post-use cleanup, and stream large .ZIP and .JSON backup chunks incrementally into OPFS /tmp without materializing…
Changed:    `src/storage/opfsTempStream.ts`, `src/storage/opfsStorage.ts`, `src/domain/syncAndExports.ts`, `src/domain/backupArchive.ts`, `src/utils/webFileActions.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/storage/__tests__/opfsStorage.test.ts`, `src/storage/__tests__/photoHydrationAndWorker.test.ts`, `src/domain/__tests__/syncAndExports.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-033: "The Development" Developer & Troubleshooting Screen, Permanent Tier Hierarchy & Production Guardrails

Why:        Relocate advanced, non-routine operational controls out of Settings into a dedicated lazy-loaded "The Development" developer screen with a permanent non-closeable Tier/Memory Hierarchy block, isolated error boundary, OPFS/IDB quota…
Changed:    `src/domain/developmentGuardrails.ts`, `src/domain/__tests__/developmentGuardrails.test.ts`, `src/storage/storageProtection.ts`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/DevelopmentScreen.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-034: "Barn Bench" Fast Sequential Batch Entry Mode

Why:        Let breeders walk down a cage row logging weights, body condition scores, nail trims, or cage moves rapidly with auto-advance and minimal modal switching.
Changed:    `src/domain/bench.ts`, `src/domain/__tests__/bench.test.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/BenchScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HerdScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-035: Batch Cage Card, Compact Mini-Sheet & Pedigree Printing from Herd Multi-Select

Why:        Print cage cards, 4-up mini pedigrees, 4x6 photo cards, or stacked pedigrees for multiple selected animals in one pass for shows, auctions, or transport.
Changed:    `src/domain/batchPrint.ts`, `src/domain/__tests__/batchPrint.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/HerdScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-036: QR-Coded Cage Cards & Visual Hutch-Row / Facility Pen Board

Why:        Embed scannable QR codes on printable cage cards that open the animal profile route directly in the PWA, and provide a visual Hutch-by-Hutch / Cage Row & Pasture Board grouping pens by barn section with linked feedlot inventories and…
Changed:    `src/domain/qrCode.ts`, `src/domain/facilityBoard.ts`, `src/domain/models.ts`, `src/domain/batchPrint.ts`, `src/domain/syncAndExports.ts`, `src/domain/__tests__/qrCode.test.ts`, `src/domain/__tests__/facilityBoard.test.ts`, `src/domain/__tests__/batchPrint.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/FacilityPenBoard.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-037: Side-by-Side Multi-Candidate Pairing Comparison Matrix (Breeding Lab)

Why:        Compare one dam against multiple candidate sires (or vice versa) in a single Breeding Lab table showing COI %, shared bottleneck ancestors, carrier risk flags, and predicted coat varieties side by side.
Changed:    `src/domain/pairingMatrix.ts`, `src/domain/__tests__/pairingMatrix.test.ts`, `src/components/PairingComparisonMatrix.tsx`, `src/components/breeding/PairingLoggerSection.tsx`, `src/components/breeding/GeneticsBreakdownSection.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/breeding/LitterOutcomeModal.tsx`, `src/components/breeding/useBreedingBindings.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-038: Color-Coded Allele Provenance, Unique-Ancestor Dimming & ARBA Registration Flags

Why:        Color-code alleles by inheritance provenance (sire vs. dam vs. offspring vs. manual), dim unique non-convergent ancestors on pedigree trees to highlight linebred convergence, and flag Gen 0–3 pedigree nodes in red when missing ARBA…
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/pedigreeAnalysis.ts`, `src/domain/__tests__/pedigreeAnalysis.test.ts`, `src/components/ColoredGenotypeDisplay.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/breeding/GeneticsBreakdownSection.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-039: Pedigree Print Orientation Toggle, Optional Breeder Logo, ARBA lbs.oz Notation & Direct Offline PDF Export

Why:        Allow breeders to switch ARBA pedigrees between Landscape and Portrait 8.5"x11", attach a rabbitry/barn logo in the header, toggle ARBA lbs.oz decimal dot weights, and download a .PDF file directly 100% offline.
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/domain/__tests__/pdfExporter.test.ts`, `src/utils/webPdfActions.ts`, `src/storage/webSqliteAdapter.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-040: 8-Generation Pedigree Tree Mode, Custom Print Styling Presets & Shareable HTML Pedigree Cards

Why:        Let breeders view and export up to 8 generations on demand, customize pedigree print borders, colors, and layouts safely on crisp white paper, and export lightweight standalone shareable pedigree HTML cards.
Changed:    `src/domain/models.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/domain/exporters/exporterTypes.ts`, `src/domain/exporters/registry.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/ImportExportHubScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-041: Structured Show Placements, Wins, Judge Notes & E-Leg Vault

Why:        Capture structured show results, judge feedback, legs, and E-Leg certificate photos per entered animal so GC progress and show wins automatically enrich pedigrees, Binder, and breeder reports.
Changed:    `src/domain/models.ts`, `src/domain/showResults.ts`, `src/domain/__tests__/showResults.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/reportGenerators.ts`, `src/domain/binder.ts`, `src/domain/binderSections.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/exporters/registry.ts`, `src/domain/speciesMigration.ts`, `src/domain/syncOutbox.ts`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/HerdScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-042: Genetic Variety / Coat Explorer Sandbox (What-If Playground in Breeding Lab)

Why:        Let breeders experiment with hypothetical loci combinations and What-If crosses inside Breeding Lab and see predicted coat varieties, hidden carriers, and alerts without creating temporary animal records first.
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngine.test.ts`, `src/components/CoatExplorerSandbox.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-043: Rate of Gain, Comparative Weight Charts & Litter Survival Curves

Why:        Track kit/offspring survival rate per dam and sire, chart litter weight-gain milestones across seasons, and compare multi-animal Rate of Gain curves on an age-in-days axis with native target/goal overlays.
Changed:    `src/domain/models.ts`, `src/domain/growthAnalytics.ts`, `src/domain/__tests__/growthAnalytics.test.ts`, `src/domain/syncAndExports.ts`, `src/domain/reportCatalog.ts`, `src/domain/reportGenerators.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`, `src/components/HerdScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-044: Feed Inventory Ledger, Tag Lot-Number OCR & Biosecurity Auto-Purge

Why:        Track purchased feed lots, allocate intake to pens and litters, scan feed tag stamps before deep compression with manual fallback, auto-purge heavy raw tag images after lot indexing, and keep an offline feed manufacturer recall & hotline…
Changed:    `src/domain/models.ts`, `src/domain/feedInventory.ts`, `src/domain/feedManufacturerDirectory.ts`, `src/domain/__tests__/feedInventory.test.ts`, `src/storage/feedTagOcr.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/FeedLedgerScreen.tsx`, `src/components/FacilityPenBoard.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-045: Offline Photo Pedigree Scanning & Local OCR Importer

Why:        Allow breeders to snap a photo or upload JPG/PNG/WebP/PDF scans of paper pedigrees completely offline, review/correct extracted ancestor names, ear tattoos, weights, and ARBA registration numbers across 3 generations, and stage them…
Changed:    `src/domain/importers/pdfScanExtractor.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/__tests__/pedigreeOcrParser.test.ts`, `src/storage/pedigreeOcrScanner.ts`, `src/components/PedigreeOcrScannerPanel.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx`, `src/components/ImportExportHubScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-046: Local Economic Ledger, Meat/Pelt Processing Yields & 4-H/FFA Project Books

Why:        Provide offline barn bookkeeping with receipt photos, automated animal/litter P&L margins, meat/pelt carcass yield and pelt grading logs, and printable 4-H/FFA youth livestock project completion books.
Changed:    `src/domain/models.ts`, `src/domain/economicsLedger.ts`, `src/domain/__tests__/economicsLedger.test.ts`, `src/domain/reportCatalog.ts`, `src/domain/reportGenerators.ts`, `src/domain/syncOutbox.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-047: Post-Crash Alignment, Ready External Exporters, Feed/Archive Parity & Android WebView Print/Share

Why:        Realign the entire codebase after build-crash drift, keep the PWA locked to React + Vite + TypeScript, complete half-done exporters and migration/inspector coverage, and make pedigree/binder print & share work seamlessly on desktop, mobile…
Changed:    `AGENTS.md`, `.env.example`, `package.json`, `public/version.json`, `src/domain/upgradeGate.ts`, `src/domain/speciesMigration.ts`, `src/domain/archiveInspector.ts`, `src/domain/exporters/exporterTypes.ts`, `src/domain/exporters/registry.ts`, `src/native/pedigreeBridge.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/index.css`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PrintBridge.kt`, `.github/structure.txt`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-048: Hybrid Architecture Guardrails & React-Only Web App Lock

Why:        Prevent AI Studio, GitHub import triage, or contributors from misinterpreting the hybrid Kotlin Android WebView wrapper (`android-wrapper/`) as a signal to rewrite the React web app into Kotlin.
Changed:    `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `metadata.json`, `package.json`, `index.html`, `android-wrapper/README.md`, `android-wrapper/build.gradle.kts`, `android-wrapper/settings.gradle.kts`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `.github/structure.txt`, `.github/workflows/build-android-apk.yml`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-049: Client CRM, Buyer Waitlist, Reservations & Deposit Reminders

Why:        Track buyer contacts, waitlist queues, animal/litter reservations, deposit due reminders, and printable sales agreements offline without cloud dependencies.
Changed:    `src/domain/models.ts`, `src/domain/clientCrm.ts`, `src/domain/__tests__/clientCrm.test.ts`, `src/domain/reportCatalog.ts`, `src/domain/reportGenerators.ts`, `src/domain/syncOutbox.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/ClientCrmScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-050: Alternative Certificates, Show Entry/Remark Cards & IAGARB Wool/Fiber Tracking

Why:        Support alternative companion birth/breeding certificates, printable/emailable show documents directly from show rosters, family portrait & IAGARB Angora pedigree templates, and wool/fiber harvest logging.
Changed:    `src/domain/models.ts`, `src/domain/woolFiber.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/showDocuments.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/syncAndExports.ts`, `src/domain/pdfExporter.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/WoolHarvestPanel.tsx`, `src/components/HerdScreen.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/woolFiber.test.ts`, `src/domain/__tests__/alternativeCertificates.test.ts`, `src/domain/__tests__/showDocuments.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-051: Founder Loss / Heritability Analytics, Interactive Barn Scheduler Gantt & LAN P2P Outbox Sync

Why:        Provide heritability trends, founder-loss analytics, drag-and-drop chore scheduling with smart escalation, and serverless LAN P2P outbox sync.
Changed:    `src/domain/models.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/scheduler.ts`, `src/domain/p2pSyncProtocol.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/SchedulerGantt.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/pedigreeAnalytics.test.ts`, `src/domain/__tests__/scheduler.test.ts`, `src/domain/__tests__/p2pSyncProtocol.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-052: Post-Import Bootability, Bundle Hygiene, Atomic SQLite Migrations & Memory Hardening

Why:        Harden post-import booting stability, first-paint loading speed, bundle footprint, and mobile memory management without breaking offline-first guarantees.
Changed:    `.env.example`, `.github/workflows/build-android-apk.yml`, `index.html`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx`, `src/engine/binaryEncoding.ts`, `src/domain/deviceCapability.ts`, `src/domain/syncAndExports.ts`, `src/storage/storageProbes.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/utils/webFileActions.ts`, `src/utils/useAccessibleDialog.ts`, `src/components/AnimalPhotoGallery.tsx`, `src/components/CrashErrorBoundary.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/storage/__tests__/postImportHardening.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-053: v0.1.0-alpha.2 Release Readiness: Targeted Strict TS, Cold-Start Splits, Worker Freeze Trim, Unified PWA+APK Release CI & Prompt Governance

Why:        Prepare The Free Pedigree Project cleanly for its v0.1.0-alpha.2 GitHub release tag with zero new features—optimizing cold-start payload, compiler strictness, mobile worker memory cleanup, unified PWA+Android APK release packaging, plan…
Changed:    `tsconfig.json`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/hooks/useWorkspaceStore.ts`, `src/storage/offThreadWorkerClient.ts`, `.github/workflows/release.yml`, `public/version.json`, `fastlane/metadata/android/en-US/changelogs/1.txt`, `docs/HOW_TO_CREATE_A_RELEASE.md`, `.github/WORKFLOWS_GUIDE.md`, `README.md`, `prompts/master_system_prompt.md`, `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/fix_error_log_prompt.md`, `src/domain/__tests__/releaseReadiness.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-054: Zero-Server Breeder Showcase & For-Sale Catalog Exporter

Why:        Let breeders mark eligible livestock For Sale with asking price and buyer notes, configure public contact details in Barn Settings, and export a self-contained static HTML storefront & printable buyer stock sheet without any server.
Changed:    `src/domain/models.ts`, `src/domain/inputSanitization.ts`, `src/domain/breederShowcase.ts`, `src/domain/exporters/registry.ts`, `src/domain/syncAndExports.ts`, `src/storage/webSqliteAdapter.ts`, `src/components/AnimalEditorModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/domain/__tests__/breederShowcase.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-055: Health Reference Wiki Links, Local Veterinary PDF Folder Pointer & External Backup Reminders

Why:        Provide curated online links to external rabbit and livestock health wikis alongside a simple local device folder pointer for personal offline veterinary PDFs, paired with periodic reminders to back up external document folders.
Changed:    `src/domain/healthReference.ts`, `src/storage/localSyncChannels.ts`, `src/storage/vetDocsFolder.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/HealthReferencePanel.tsx`, `src/App.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/healthReference.test.ts`, `src/storage/__tests__/vetDocsFolder.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-056: Restricted Health Wiki Article Sources Blocklist (House Rabbit Society & Custom Rules)

Why:        Maintain a restricted sources list for health wiki article connections starting with House Rabbit Society.
Changed:    `src/domain/healthReference.ts`, `src/storage/vetDocsFolder.ts`, `src/components/HealthReferencePanel.tsx`, `src/domain/__tests__/healthReference.test.ts`, `src/storage/__tests__/vetDocsFolder.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-057: Preferred Wiki Sources, English USA (en-US) App Locale & Multi-Language Wiki Filter

Why:        Create a preferred sources list for health wiki links (Merck Veterinary Manual, USDA & equivalent federal agencies in all countries, and state/federal/land-grant universities in all countries), define the app locale as English USA (en-US),…
Changed:    `src/domain/models.ts`, `index.html`, `vite.config.ts`, `src/domain/healthReference.ts`, `src/storage/vetDocsFolder.ts`, `src/components/HealthReferencePanel.tsx`, `src/domain/__tests__/healthReference.test.ts`, `src/storage/__tests__/vetDocsFolder.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-058: Breeding Calendar Moon/Holiday/Weather Overlays, Mileage & Tax Report Log & Personal Barn Journal

Why:        Add offline moon-phase and holiday markers plus an optional online 7-day weather forecast strip to the Breeding Calendar, track IRS-deductible farm/show mileage with annual tax reports, and add a date-organized Personal Barn Journal with…
Changed:    `src/domain/models.ts`, `src/domain/breedingCalendar.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/journal.ts`, `src/storage/weatherForecast.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/BreedingCalendarPanel.tsx`, `src/components/MileageTaxPanel.tsx`, `src/components/JournalScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/breedingCalendar.test.ts`, `src/domain/__tests__/mileageTaxLog.test.ts`, `src/domain/__tests__/journal.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-059: The Judge's Notebook (Dedicated Show Judge Module)

Why:        Add an optional module for show judges to manage assigned show dates, club contacts, travel mileage, judging expenses, bid statuses, and judging contracts.
Changed:    `src/domain/models.ts`, `src/domain/judgeNotebook.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/domain/syncAndExports.ts`, `src/domain/backupArchive.ts`, `src/domain/backupStatus.ts`, `src/domain/backupVault.ts`, `src/domain/sampleData.ts`, `src/domain/speciesMigration.ts`, `src/domain/dataHealthCheck.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/JudgeNotebookScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/judgeNotebook.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-060: Optional Cloud App-Folder Sync (Google Drive AppFolder / OneDrive AppRoot) & 403/507 Quota Circuit Breaker

Why:        Support strictly optional app-folder cloud delta sync with tight-storage incremental chunking and an immediate 403/507 quota circuit breaker that protects local IndexedDB writes.
Changed:    `src/domain/cloudAppFolderSync.ts`, `src/storage/cloudAppFolderSync.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `src/domain/__tests__/cloudAppFolderSync.test.ts`, `src/storage/__tests__/cloudAppFolderSync.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-061: Developer Console Tabbed Reorganization, Collapsible Subunits & OPFS/Runtime Telemetry

Why:        Optimize the developer page, identify and surface unadded useful internal tools, organize the workspace into clean tabbed and collapsible subunits with a header Open All toggle to improve UI/UX.
Changed:    `src/domain/developmentGuardrails.ts`, `src/domain/__tests__/developmentGuardrails.test.ts`, `src/storage/storageProbes.ts`, `src/storage/opfsTempStream.ts`, `src/storage/opfsStorage.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/DevelopmentScreen.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-062: Alpha-to-Release Optimization: CI & Android APK Hardening, IndexedDB Quota Recovery, Print Stage XSS Sanitization & Sub-500kB Bundle Splits

Why:        Prepare The Free Pedigree Project from Alpha to release with zero new features by fixing highest-risk CI, storage, security, and cold-start bundle bottlenecks while guaranteeing bootability.
Changed:    `.env.example`, `.github/workflows/build-android-apk.yml`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PedigreeAssetPathHandler.kt`, `src/storage/webSqliteAdapter.ts`, `src/components/PrintPreviewModal.tsx`, `src/domain/backupVault.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `vite.config.ts`, `src/utils/__tests__/printPreviewHelpers.test.ts`, `src/domain/__tests__/releaseReadiness.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-063: Mobile Chrome Dev Preview Boot Memory Guard: Inline Sourcemap Stripping, Direct Lucide Icon ESM & Lazy Error-Boundary Export

Why:        Fix mobile Chrome Preview iframe Aw Snap crashes on startup by eliminating excessive dev-mode JS parse memory and inline source map bloat.
Changed:    `vite.config.ts`, `src/components/CrashErrorBoundary.tsx`, `src/components/DevelopmentErrorBoundary.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-064: GitHub Pages Deployment, Subpath Routing & Search Engine Optimization (SEO)

Why:        Optimize all GitHub Pages for utility, setup, social preview cards, and search engine discoverability.
Changed:    `index.html`, `public/robots.txt`, `public/sitemap.xml`, `public/404.html`, `.github/workflows/deploy-pages.yml`, `README.md`, `package.json`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-065: Boot Stability & Stale-Chunk Recovery: 504 Outdated-Dep Auto-Reload, Pre-Boot Error Separation & Safe EOF Sourcemap Stripping

Why:        Eliminate transient first-load boot errors after updates or dev restarts that only disappear on manual refresh.
Changed:    `vite.config.ts`, `index.html`, `public/boot/guard.js`, `src/main.tsx`, `src/utils/lazyRoute.tsx`, `src/utils/__tests__/lazyRoute.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-066: Alpha 3 Modular Core Primitives, Multi-Platform Storage Bridges, Decoupled @features/* Modules & Parameterized Android Wrapper

Why:        Execute the modular architecture plan with strict three-layer boundaries, iOS/desktop/Android storage and print bridges, decoupled feature packages, and zero boot or Alpha 2 baseline regressions.
Changed:    `src/engine/primitives/index.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/primitives/crypto.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/bridge/desktopBridgeAdapter.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `src/engine/storage/nativeBridgeStorageAdapter.ts`, `src/features/csv-exporter/csvExporter.ts`, `src/features/backup-vault/portableVault.ts`, `src/features/document-export/htmlPrintPackage.ts`, `src/features/ics-calendar/icsBuilder.ts`, `src/features/ocr-parser/ocrTextPipeline.ts`, `src/app/ModuleHider.ts`, `src/app/pedigreeAppWiring.ts`, `src/hooks/useWorkspaceStore.ts`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/settings.gradle.kts`, `ios-wrapper/BRIDGE_CONTRACT.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-067: Modularity Baseline: Boot-Entry Lock, 100% Extraction Inventory & Pure Shared Primitives Decoupling

Why:        Lock boot/entry stability, classify 100% of shared vs domain modules, and extract pure content-agnostic primitives from remaining shared src/domain and src/utils modules without breaking Alpha 2 exports.
Changed:    `EXTRACTION_INVENTORY.md`, `ROADMAP.md`, `src/domain/improvementRegistry.ts`, `src/engine/primitives/index.ts`, `src/engine/primitives/crypto.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/primitives/themeColor.ts`, `src/engine/primitives/qrCodec.ts`, `src/engine/primitives/genericSync.ts`, `src/engine/primitives/genericRegistries.ts`, `src/engine/primitives/deviceCapabilityProfile.ts`, `src/engine/primitives/pdfDocumentExtractor.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/domain/importers/pdfScanExtractor.ts`, `src/app/pedigreeAppWiring.ts`, `src/utils/es2018Shims.ts`, `src/utils/useVirtualWindow.ts`, `src/utils/lazyRoute.tsx`, `src/domain/__tests__/modularLayerArchitecture.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-068: AI Studio GitHub Import Fast-Boot, Compact Initial Output & Cold-Start Optimizations

Why:        Speed up AI Studio startup when importing from GitHub, keep prompts/master_system_prompt.md mandatory, and reduce initial screen output.
Changed:    `AGENTS.md`, `.npmrc`, `vite.config.ts`, `src/domain/__tests__/releaseReadiness.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-069: Alpha 3 Modularity Remediation: Full Utils Decoupling, IPlatformBridge Context DI, iOS SQLite Backing Seam & Boundary Guardrails

Why:        Close all remaining modularity gaps after Phase 1 DI rollout: decouple src/utils/*, remove all concrete pedigreeBridge imports from components/utils/storage, route iOS WKWebView SQLite persistence through NativeBridgeStorageAdapter, fix…
Changed:    `src/index.css`, `src/utils/lazyRoute.tsx`, `src/utils/webFileActions.ts`, `src/utils/webPdfActions.ts`, `src/utils/googleCalendarClient.ts`, `src/app/PlatformBridgeContext.tsx`, `src/app/pedigreePdfActions.ts`, `src/app/pedigreeCalendarClient.ts`, `src/app/pedigreeAppWiring.ts`, `src/engine/bridge/platformBridge.interface.ts`, `src/native/pedigreeBridge.ts`, `src/storage/storageProtection.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/CrashErrorBoundary.tsx`, `src/components/HealthReferencePanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/DevelopmentScreen.tsx`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `EXTRACTION_INVENTORY.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-070: Alpha 3 Modularity Hardening: iOS Backing-Store Write Guard, True Utils Isolation, Zero-Cycle Gate, Core Typecheck & Wrapper Contracts

Why:        Review the completed Alpha 3 modularity rollout, fix missed runtime bugs and boundary leaks, eliminate circular dependencies, harden core storage/bridge adapters, and add an isolated core build profile.
Changed:    `src/storage/webSqliteAdapter.ts`, `src/storage/__tests__/nativeBackingStore.test.ts`, `src/app/PlatformBridgeContext.tsx`, `src/utils/canvasUtils.ts`, `src/utils/webPdfActions.ts`, `src/utils/googleCalendarClient.ts`, `src/utils/webFileActions.ts`, `src/utils/es2018Shims.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/inputSanitization.ts`, `src/domain/syncOutbox.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/bridge/desktopBridgeAdapter.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/storage/browserStorageAdapters.ts`, `src/engine/storage/sqliteWasmStorageAdapter.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/photoHydration.ts`, `src/engine/index.ts`, `src/engine/codecs/index.ts`, `src/engine/sync/index.ts`, `tsconfig.engine.json`, `package.json`, `apple-wrapper/BRIDGE_CONTRACT.md`, `apple-wrapper/WKWebViewSQLiteContract.md`, `desktop-wrapper/BRIDGE_CONTRACT.md`, `desktop-wrapper/INSTALLER_TARGETS.md`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `EXTRACTION_INVENTORY.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-071: Engine Extraction Readiness: Core→Domain Rename, Engine Dependency Direction, Layer Audit Ratchet & Shared Text Encoders

Why:        Review the modularity rollout, fix gaps after the `@core` → `@engine` migration, avoid the term "core" (reserved for the Core Pedigree brand), and add automated enforcement.
Changed:    `src/engine/binaryEncoding.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/engine/codecs/textFormats.ts`, `scripts/audit-layers.ts`, `scripts/layer-allowlist.json`, `tsconfig.engine.json`, `package.json`, `.github/workflows/ci.yml`, `EXTRACTION_INVENTORY.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-072: Isolated Engine Extraction Rehearsal Gate & Shared Text-Format Codec Tests

Why:        Add an automated temp-directory extraction rehearsal proving @engine, @features, and src/utils compile standalone without domain/app/storage files, and add direct engine codec unit tests.
Changed:    `scripts/rehearse-engine-extraction.ts`, `package.json`, `.github/workflows/ci.yml`, `src/engine/__tests__/textFormats.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-073: Shared Canvas/OCR Decoding, SQLite Statement Cleanup & Workflow Modularity Gates

Why:        Improve modularity and workflows, verify boot and loading, optimize memory management, and reduce token use.
Changed:    `src/utils/canvasUtils.ts`, `src/storage/pedigreeOcrScanner.ts`, `src/storage/feedTagOcr.ts`, `src/storage/webImageOptimizer.ts`, `src/storage/webSqliteAdapter.ts`, `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `.github/workflows/build-android-apk.yml`, `.github/workflows/guardrails.yml`, `.github/workflows/export_repo_to_md.yml`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-074: Settings UI/UX Modernization, Logical Subunits, Title Header & System Links

Why:        Improve the UI/UX of the settings page by condensing logically related items into shared subunits in logical order, adding title text, and providing links to prompts, about, developer, and help pages.
Changed:    `src/components/SettingsAndSyncScreen.tsx`, `src/components/AboutModal.tsx`, `src/App.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-075: Dependency Reduction, Deprecated API & Legacy Config Remediation

Why:        Remove unused/deprecated dependencies, replace outdated runtime/API calls and legacy syntax, and clean up unsupported or obsolete configurations across the app without feature loss.
Changed:    `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/engine/binaryEncoding.ts`, `src/domain/__tests__/binaryEncoding.test.ts`, `src/storage/storageProtection.ts`, `src/components/PWAInstallButton.tsx`, `src/components/ImportExportHubScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-076: Older-Browser Performance, Zero-Dep ES2018+ Shims & Graceful CSS/API Fallbacks

Why:        Improve performance and runtime compatibility in older ES2018-era browsers while preserving memory management, strict modularity, and graceful degradation when APIs or CSS features are unavailable.
Changed:    `src/utils/es2018Shims.ts`, `src/storage/weatherForecast.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/index.css`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/AnimalPhotoGallery.tsx`, `src/storage/__tests__/es2018AndPwaUpdate.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-077: Settings Consolidation, Collapsible Subunits, Open All Control & Jump Navigation

Why:        Merge overlapping items into unified units/subsections, simplify Settings navigation, make every subunit collapsible with all subunits collapsed by default except the top unit closest to the title, and add an Open All button near the title.
Changed:    `src/components/SettingsAndSyncScreen.tsx`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-078: Multi-Platform & Multi-Model Agent Rules, NO PENDING WORK Notice & Preflight Tooling Repair

Why:        Optimize repository rules, prompt workflows, and preflight tooling for broad compatibility across coding platforms and models, and change the no-pending notice to NO PENDING WORK.
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `GEMINI.md`, `AGENTS.md`, `ROADMAP.md`, `prompts/master_system_prompt.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.github/copilot-instructions.md`, `.clinerules`, `.roorules`, `.aider.conf.yml`, `.github/structure.txt`, `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/fix_error_log_prompt.md`, `prompts/preflight/uni/preflight.config.json`, `prompts/preflight/uni/handoff-state.schema.json`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/scripts/preflight-run-context.mjs`, `prompts/preflight/uni/pf-launcher-uni.md`, `.github/workflows/preflight.yml`, `package.json`, `tsconfig.json`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-079: Reusable Modularity Check & Reusability Check Prompts + Two-Pass Boundary & Utility Consolidation

Why:        Provide project-agnostic reusable modularity and reusability evaluation/remediation prompts in /prompts/, improve both prompts, and apply two passes of modularity and reusability improvements across the codebase.
Changed:    `prompts/preflight/uni/run/modularity-check.md`, `prompts/preflight/uni/run/reusability-check.md`, `src/domain/promptsCatalog.ts`, `scripts/audit-layers.ts`, `src/engine/primitives/sanitization.ts`, `src/engine/primitives/crypto.ts`, `src/domain/calendarExport.ts`, `src/hooks/useWorkspaceStore.ts`, `src/utils/webPdfActions.ts`, `src/utils/lazyRoute.tsx`, `src/utils/webFileActions.ts`, `src/utils/googleCalendarClient.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-080: Dev Lucide ESM Resolution, Boot Graph Decoupling & Parallel SQLite Startup Hydration

Why:        Diagnose and eliminate extreme dev/first-load latency and shrink the initial boot bundle and startup SQLite/IndexedDB waterfall.
Changed:    `vite.config.ts`, `src/domain/models.ts`, `src/domain/backupVault.ts`, `src/domain/sampleData.ts`, `src/domain/carrierGenetics.ts`, `src/domain/calendarExport.ts`, `src/domain/journal.ts`, `src/domain/judgeNotebook.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/backupStatus.ts`, `src/domain/upgradeGate.ts`, `src/domain/archiveInspector.ts`, `src/features/ics-calendar/icsBuilder.ts`, `src/storage/pwaUpdateManager.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/storageProtection.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/app/pedigreeAppWiring.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-081: Prompt Changelog Registry, Core Hygiene/PII Prompt & Split Module Catalog System

Why:        Audit core files for content-specific names (preserving domain modules like useBarnStore.ts), track prompt changes with recovery invariants, add an optimized core-naming + PII audit prompt, and provide a live Core/Non-Content vs…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `PROMPT_CHANGES.md`, `MODULES.md`, `package.json`, `src/domain/promptsCatalog.ts`, `src/domain/promptRegistry.ts`, `src/domain/moduleCatalog.ts`, `scripts/verify-prompts.ts`, `scripts/list-modules.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/moduleCatalog.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-082: Three-Phase Full-Sweep Routine, Catalog/Inventory Sync & Typed Memory Probe

Why:        Define one comprehensive full-sweep verification routine and clear every issue it surfaced: stale MODULES.md, missing EXTRACTION_INVENTORY coverage for the split SQLite row mapper/writer modules, and untyped performance.memory access in…
Changed:    `AGENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `src/hooks/useWorkspaceStore.ts`, `package-lock.json`, `IMPROVEMENTS.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-083: Complete Gradle Wrapper, Static Android Gate & Remote APK Dispatch

Why:        Fix the Android wrapper issues that do not require a multi-gigabyte SDK install, document what the full build needs, and make the GitHub APK build callable from a local agent.
Changed:    `android-wrapper/gradlew`, `android-wrapper/gradlew.bat`, `android-wrapper/gradle/wrapper/gradle-wrapper.jar`, `android-wrapper/app/src/main/assets/www/.gitkeep`, `android-wrapper/scripts/stage-web-assets.sh`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/README.md`, `scripts/verify-android.ts`, `scripts/android-build-remote.mjs`, `package.json`, `IMPROVEMENTS.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-084: Preflight Workflow Validation Fix (Never-Starting CI Job)

Why:        Find out why the preflight workflow had never passed and make it actually run, now that CI results are readable from the public API.
Changed:    `.github/workflows/preflight.yml`, `IMPROVEMENTS.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-085: CI Honesty: Pages Deploy Guard & Dependency Audit Trigger Fix

Why:        Stop a deploy workflow from reporting failures for conditions it cannot control, and make the dependency audit actually re-run when the npm lockfile changes.
Changed:    `.github/workflows/deploy-pages.yml`, `.github/workflows/security-audit.yml`, `IMPROVEMENTS.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-086: Registry Maintainability: Five Part Modules & On-Demand Rationale Prose

Why:        Make the improvement registry reviewable and stop shipping explanatory prose that only the markdown/JSON export ever reads.
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/improvements/types.ts`, `src/domain/improvements/rationales.ts`, `scripts/audit-layers.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-087: Production Chunk-Cycle Gate (Dev-Passes/Prod-Breaks Guard)

Why:        Stop a bundling split that works in dev from shipping a production build that throws on first use.
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-cycle-allowlist.json`, `package.json`, `.github/workflows/ci.yml`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-088: Diagnostics Chunks Stay Precached (Offline-First Beats Install Size)

Why:        Keep every reachable feature working on a first run with no network, without paying for it with a panel that only fails offline.
Changed:    `vite.config.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-089: Barn Store Surface Contract (Prerequisite for the Slice Decomposition)

Why:        Make it impossible to lose or rename a store action while `useBarnStore` is split up, without a DOM test harness the project does not have.
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-090: Barn Store Decomposition Begins: Pure Policy Leaves First

Why:        Start shrinking the 9.5k-line store without changing behaviour, one provably pure slice at a time.
Changed:    `src/hooks/workspaceStore/photoCacheBudget.ts`, `src/hooks/__tests__/photoCacheBudget.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-091: Backup-Reminder Policy Extracted From the Barn Store

Why:        Keep the reminder logic testable and out of the monolith, without changing when or how the app nags about backups.
Changed:    `src/hooks/workspaceStore/backupReminder.ts`, `src/hooks/__tests__/backupReminder.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-092: Backup-Reminder Callbacks Moved Into a Sub-Hook

Why:        Make the store actually smaller by moving the reminder actions out, not just their inline expressions.
Changed:    `src/hooks/workspaceStore/useBackupReminderActions.ts`, `src/hooks/__tests__/backupReminderActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-093: Photo Cache Cluster Moved Into a Sub-Hook

Why:        Get the photo cache and its four loaders out of the monolith while keeping the memory behaviour and lookup order identical.
Changed:    `src/hooks/workspaceStore/usePhotoCache.ts`, `src/hooks/__tests__/photoCache.test.ts`, `src/hooks/useWorkspaceStore.ts`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-094: Task & Memo Alert Dismissals Moved Into a Sub-Hook

Why:        Shrink the barn store again with the smallest remaining cluster, without changing when an ignored task or dismissed memo alert returns.
Changed:    `src/hooks/workspaceStore/useAlertDismissals.ts`, `src/hooks/__tests__/alertDismissals.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-095: Cloud-Sync Settings & PKCE Actions Moved Into a Sub-Hook

Why:        Move the cloud app-folder settings and sign-in controls out of the store so the OAuth hand-off and its toasts are readable and testable in one place.
Changed:    `src/hooks/workspaceStore/useCloudSyncActions.ts`, `src/hooks/__tests__/cloudSyncActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-096: OPFS Vault Save/Describe/Delete/Restore Moved Into a Sub-Hook

Why:        Keep the vault restore path — the one operation that overwrites a live barn — in a small, tested module instead of a 9k-line hook.
Changed:    `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/__tests__/opfsVaultActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-097: Sync-Conflict Dismissal Moved Into a Sub-Hook

Why:        Make the two ways a sync conflict is cleared share one definition of “resolved”, so dismissing and resolving can never disagree about what the settled record looks like.
Changed:    `src/hooks/workspaceStore/useSyncConflictDismissal.ts`, `src/hooks/__tests__/syncConflictDismissal.test.ts`, `src/hooks/useWorkspaceStore.ts`, `docs/plans/handoff-modularity-reusability.yaml`, `MODULES.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-098: Sync-Conflict Resolution Moved Into a Sub-Hook

Why:        Make “apply the winning/losing value” a single reviewed path, since it is the only conflict action that rewrites both the barn snapshot and the operation log.
Changed:    `src/hooks/workspaceStore/useSyncConflictResolution.ts`, `src/hooks/__tests__/syncConflictResolution.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-099: Rolling IndexedDB Backup Actions Moved Into a Sub-Hook

Why:        Give the always-available rolling vault the same tested restore ordering as the OPFS vault, instead of a second hand-copied sequence.
Changed:    `src/hooks/workspaceStore/useRollingBackupActions.ts`, `src/hooks/__tests__/rollingBackupActions.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-100: OPFS /archives Offload Moved Into a Sub-Hook

Why:        Keep the archive offload — the operation that removes animals from the live barn — in a tested module that always reads the authoritative snapshot.
Changed:    `src/hooks/workspaceStore/useOpfsArchiveOffload.ts`, `src/hooks/__tests__/opfsArchiveOffload.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-101: Typed Facades Over the Barn Store Surface

Why:        Let a screen import only the part of the store it needs, without changing the flat return object that the 200-key contract pins.
Changed:    `src/hooks/workspaceStore/storeFacades.ts`, `src/hooks/__tests__/storeContract.keys.json`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-102: Animal CRUD Moved Into `useAnimalsCrud`

Why:        Keep the four actions that write or remove animal rows together, so the revision and outbox rules are written once instead of four times.
Changed:    `src/hooks/workspaceStore/useAnimalsCrud.ts`, `src/hooks/__tests__/animalsCrud.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-103: One Destructive-Restore Orchestrator With Verified Rollback

Why:        Make it impossible for a restore path to skip the safety snapshot or reorder the steps that protect a live barn.
Changed:    `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`, `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts`, `docs/decisions/0001-destructive-restore.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-104: Sweep Hardening: Quota Tests, Import A11y, No Blanket Host Allow

Why:        Close the small, concrete gaps the full sweep found instead of leaving them as report findings.
Changed:    `src/hooks/__tests__/animalsCrud.test.ts`, `src/hooks/__tests__/opfsArchiveOffload.test.ts`, `src/components/WipedStorageRecoveryModal.tsx`, `vite.config.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-105: Backlog Workflow Gate Now Covers Open Handoffs, Not Just Plans

Why:        Stop a new backlog item from starting while an unfinished handoff still owns the work — the gate only looked for plans and silently ignored handoffs.
Changed:    `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `docs/plans/suggestions-backlog.md`, `src/domain/promptRegistry.ts`, `src/domain/promptsCatalog.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-106: Photo Mutations Moved Into `usePhotoMutations`

Why:        Keep the four photo writes together, because the easy mistakes are all photo-specific: two primaries, wrong sort order, or binary payloads leaking into the sync log.
Changed:    `src/hooks/workspaceStore/usePhotoMutations.ts`, `src/hooks/__tests__/photoMutations.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-107: Breeding Lifecycle Moved Into `useBreeding`

Why:        Keep the rule that a breeding record and its post-birth chores agree about dates in one place, instead of five callbacks that each half-implement it.
Changed:    `src/hooks/workspaceStore/useBreeding.ts`, `src/hooks/__tests__/breeding.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-108: React-Free Store Ports Factory (`createStorePorts`)

Why:        Let backup import, reconciliation and tests drive the same mutation slices as the UI, without mounting a React component to get a write queue and revision allocator.
Changed:    `src/hooks/workspaceStore/storePorts.ts`, `src/hooks/__tests__/storePorts.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-109: Milestone Closure Is Not a Turn Boundary

Why:        A handoff run asked to go milestone to milestone stopped after each green verification instead of continuing, because the closure ritual read like the end of the work.
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `GEMINI.md`, `prompts/resume_backlog_plan_prompt.md`, `src/domain/promptRegistry.ts`, `src/domain/promptsCatalog.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-110: Sync Outbox Retention (Age Window Plus Hard Cap)

Why:        Stop the sync operation log from growing for the life of the install, which made every full rewrite pay for the entire history.
Changed:    `src/domain/syncRetention.ts`, `src/hooks/useWorkspaceStore.ts`, `EXTRACTION_INVENTORY.md`, `src/hooks/__tests__/syncRetention.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-111: Bulk Sync-Conflict Resolution in One Merge

Why:        Clearing a review queue of conflicts meant clicking through each one, and each click rewrote the snapshot and the whole operation log — twenty conflicts, twenty full merges.
Changed:    `src/hooks/workspaceStore/useSyncConflictResolution.ts`, `src/hooks/__tests__/syncConflictBulkResolve.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-112: Seeded Property Tests for `mergeDeltaOperations`

Why:        Hand-picked merge fixtures prove one path each; nothing checked the properties multi-device sync actually depends on across many different divergences.
Changed:    `src/domain/__tests__/mergeDeltaProperties.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-113: Bulk Conflict Resolution Is Reachable From the Review Log

Why:        The batched resolver existed but nothing could call it — the review UI only had per-conflict buttons, so the whole queue still meant clicking each row.
Changed:    `src/components/ImportExportHubScreen.tsx`, `src/hooks/workspaceStore/useSyncConflictResolution.ts`, `docs/contracts/barn-store-contract.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-114: Contract-Change Gate Requires a Recorded Reason

Why:        The contract test froze the key set but said nothing about why it changed, so a snapshot edit could land with no explanation beyond the diff.
Changed:    `scripts/verify-contract-changelog.ts`, `docs/contracts/store-contract.md`, `package.json`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-115: Coverage Provider With a Ratcheted Floor

Why:        Test count is not coverage: the suite could grow while whole modules stayed untested, and nothing in the pipeline would notice.
Changed:    `vitest.config.ts`, `package.json`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-116: Timing Instrumentation for Restores

Why:        Slow restores were reported as “it feels slow”, with no number to compare across barn sizes or releases.
Changed:    `src/utils/perfTiming.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/utils/__tests__/perfTiming.test.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-117: Conflicts Can Be Cleared by Expiry Without a Delete Path

Why:        The review log kept every collision ever detected, and the loader sorted the whole history on every load — but there was no way to delete a row, so nothing could ever age out.
Changed:    `src/domain/syncConflictExpiry.ts`, `src/storage/localSyncChannels.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/__tests__/syncConflictExpiry.test.ts`, `EXTRACTION_INVENTORY.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-118: Development Page Is Called Development Again

Why:        “The Development” started life as a section title inside Settings and got carried over as the page name when the section became its own screen. The page is the development and diagnostics console; it should say so.
Changed:    `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/AboutModal.tsx`, `src/components/PromptsDirectoryScreen.tsx`, `src/components/SuggestionsBacklogScreen.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/storage/weatherForecast.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-119: Build-Time Site Identity: One Authored URL Instead of Hardcoded /Pedigree/ Paths

Why:        Keep the app modular and reusable so the same source deploys from a differently named repository without hand-editing public URLs.
Changed:    `scripts/siteIdentity.ts`, `scripts/verify-site-identity.ts`, `vite.config.ts`, `index.html`, `public/robots.txt`, `public/sitemap.xml`, `public/404.html`, `package.json`, `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `IMPROVEMENTS.md`, `AGENTS.md`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-120: Development Rename Reaches Files, Symbols and the Route Key

Why:        Renaming only the labels left the old settings-section name everywhere else — file names, component names, prop names, the route key, the guardrails module and the crash-dump filename — so the codebase still called the page by the wrong…
Changed:    `src/components/DevelopmentScreen.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/domain/developmentGuardrails.ts`, `src/domain/__tests__/developmentGuardrails.test.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `vitest.config.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

### IMP-121: Sync-Conflict Slice Leaves Prop Drilling

Why:        The Import/Export hub was handed conflicts and their two actions as props it only forwarded to one panel, so every conflict change re-rendered the whole hub and the derived open-conflict list was rebuilt on every render.
Changed:    `src/hooks/workspaceStore/syncConflictSlice.tsx`, `src/hooks/__tests__/syncConflictSlice.test.ts`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`
Status:     active
The restoration steps stay in the recovery bundle (`buildImprovementsRecoveryJson`).

## 2026-11-28 — Append-Only Ledgers Generated From Their Registries
Id:         IMP-122
Why:        IMPROVEMENTS.md and PROMPT_CHANGES.md were hand-maintained and generated at the same time, so the append-only header vanished on regeneration and their prose silently drifted from the registries.
Changed:    `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `src/domain/ledgerContract.ts`, `src/domain/improvementRegistry.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/types.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `scripts/verify-prompts.ts`, `scripts/verify-site-identity.ts`, `vite.config.ts`, `package.json`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`
Rejected:   Keeping a hand-appended ledger tail that regeneration carries over. It lost because two writers had already drifted ten lines in PRM-003/PRM-004, and once appends moved to the registry the region logic rendered the new contract entry and then cut it back out of the file.
Status:     active

## 2026-11-28 — Vault State Moves to Its Own Slice
Id:         IMP-123
Why:        The Import/Export hub accepted four vault collections and five vault actions as props and forwarded every one to a backup panel, so a single new vault snapshot re-rendered the whole hub.
Changed:    `src/hooks/workspaceStore/vaultSlice.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`
Status:     active

## 2026-11-28 — Sync State Moves to Its Own Slice
Id:         IMP-124
Why:        The Import/Export hub accepted the outbox, backup status, storage-protection status and the whole backup-sync/cloud-sync action surface as nineteen props it only forwarded to the sync and backup panels, so any outbox or cloud-sync change…
Changed:    `src/hooks/workspaceStore/syncStateSlice.tsx`, `src/hooks/__tests__/syncStateSlice.test.ts`, `src/components/ImportExportHubScreen.tsx`, `src/App.tsx`, `src/domain/improvementRegistry.ts`
Status:     active

## 2026-11-28 — Rev-Keyed Memoised Species Selectors
Id:         IMP-125
Why:        `baseSpeciesData` re-filtered and re-sorted every collection whenever the snapshot object changed identity, which any settings or outbox write does, so an untouched collection paid a full localeCompare sort on every store write.
Changed:    `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/__tests__/speciesSelectors.test.ts`, `src/hooks/useWorkspaceStore.ts`
Status:     active

## 2026-11-28 — Selector Cache Flushed on Dataset Replacement
Id:         IMP-126
Why:        The rev-keyed selector cache keyed on row ids and revisions could not tell a restored or imported dataset from the one it replaced: a backup holding the same ids at the same revisions with different field values would have been served from…
Changed:    `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesSelectors.test.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`
Status:     active

## 2026-11-28 — Render-Level Store Harness
Id:         IMP-127
Why:        Every store test so far was a pure-function test or a key snapshot, so the loops that actually break — a real React commit, a write through the adapter, a snapshot that comes back as a new object, derived selectors and their memo…
Changed:    `src/hooks/__tests__/workspaceStoreIntegration.test.tsx`, `src/hooks/__tests__/support/memoryStorageAdapter.ts`, `src/storage/__tests__/support/inMemoryOpfs.ts`, `package.json`
Status:     active

## 2026-11-28 — Checksum-Level Restore Verification
Id:         IMP-128
Why:        Restores verified only row counts, so a backup that landed the right number of animals with the wrong field values passed verification and silently overwrote the barn.
Changed:    `src/domain/snapshotChecksum.ts`, `src/domain/__tests__/snapshotChecksum.test.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/useOpfsVaultActions.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts`, `src/hooks/__tests__/restoreOrchestrator.test.ts`, `src/storage/__tests__/settingsRoundTripChecksum.test.ts`
Status:     active

## 2026-11-28 — Prompt Changelog Wires Up Like the Improvements Ledger
Id:         IMP-129
Why:        The prompt changelog was generated like IMPROVEMENTS.md but every entry still rendered the legacy `### PRM-0NN:` block, and its status vocabulary could not name the entry that replaced it.
Changed:    `src/domain/promptRegistry.ts`, `src/domain/ledgerContract.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `PROMPT_CHANGES.md`
Rejected:   Requiring `Supersedes` as the opt-in condition. It reads well for a revision but makes the contract branch unreachable for a first kept version, so no prompt entry could ever render the documented shape.
Status:     active

## 2026-11-28 — The Prompt Ledger Rejects Half-Opted-In Entries
Id:         IMP-130
Why:        An entry that set `decidedOn` but not `version` or `commitShaOrTag` rendered as a legacy `### PRM-` block with no failure, so a change could look logged while only part of it was.
Changed:    `src/domain/promptRegistry.ts`, `scripts/verify-prompts.ts`, `src/domain/__tests__/promptRegistry.test.ts`
Rejected:   Relying on review to catch it. The bug this closes was a field combination the formatter ignored in silence, so a check that only runs when someone notices cannot be the gate.
Status:     active

## 2026-11-28 — Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths
Id:         IMP-131
Why:        After the Alpha 3 slice work, the docs no longer described the tree: README/CONTRIBUTING/CLAUDE listed a six-gate verification suite that had grown to ten, ARCHITECTURE still pointed at the pre-split registry path, the module folders with…
Changed:    `README.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `AGENTS.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`, `docs/ARCHITECTURE_GUIDE.md`, `scripts/README.md`, `src/engine/README.md`, `src/features/README.md`, `src/storage/README.md`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/README.md`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/speciesSelectors.ts`, `src/hooks/workspaceStore/storePorts.ts`, `src/domain/models.ts`, `src/domain/inputSanitization.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/imageOptimizationSpec.ts`, `src/domain/backupVault.ts`, `src/domain/geneticsEngine.ts`, `src/domain/carrierGenetics.ts`, `src/domain/showResults.ts`, `src/domain/alerts.ts`, `src/domain/deviceCapability.ts`, `src/domain/backupArchive.ts`, `src/storage/storageProtection.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProbes.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/storage/webImageOptimizer.ts`, `src/storage/offThreadWorkerClient.ts`, `src/utils/webFileActions.ts`, `src/utils/useAsyncSubmitLock.ts`, `src/utils/useAccessibleDialog.ts`, `ios-wrapper/README.md`, `.github/WORKFLOWS_GUIDE.md`
Status:     active

## 2026-11-28 — Storage Adapters Exercised Through Their Failure Arms
Id:         IMP-132
Why:        Branch coverage sat at 41% with the storage layer weakest (webSqliteAdapter 36%, sqliteIdbPersistence 32%, browserStorageAdapters 0%), and the untaken arms were exactly the offline failure paths: QuotaExceededError purge-and-retry,…
Changed:    `src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts`, `src/storage/__tests__/opfsVaultCorruption.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Ledger Opt-In Gates for New Entries & Prompt Verification in CI
Id:         IMP-133
Why:        Both ledger gates only rejected half-opted-in entries, so a brand-new prompt revision or improvement could still be logged in the old `### IMP-` / `### PRM-` shape simply by omitting every ledger field — and `verify:prompts` ran nowhere in…
Changed:    `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `scripts/verify-prompts.ts`, `scripts/verify-improvements.ts`, `.github/workflows/ci.yml`
Status:     active

## 2026-11-28 — Tier A Screens and the Backup/Export Surfaces Render-Tested
Id:         IMP-134
Why:        The suite had one render-level file against 53 components and 68k lines, so a selector, a dialog gate or a save-lock regression could reach the user with every gate green.…
Changed:    `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/hooks/__tests__/speciesSwitch.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter
Id:         IMP-136
Why:        webSqliteAdapter.ts was still 2,609 lines and carried three unrelated jobs inside one class: connection lifecycle, reading every barn table back into a snapshot, and its own copies of the transaction envelope, batch-write and…
Changed:    `src/storage/sqliteSnapshotReaders.ts`, `src/storage/sqliteMutationHelpers.ts`, `src/storage/__tests__/sqliteSnapshotReaders.test.ts`, `src/storage/__tests__/sqliteMutationHelpers.test.ts`, `src/storage/webSqliteAdapter.ts`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Handoff Closure Must Scan Every Handoff File
Id:         IMP-137
Why:        Finishing one handoff was reported as `NO PENDING WORK` while `docs/plans/handoff-modularity-reusability.yaml` still had seven open steps. The workflow only ever looked at the file it was reading, so a second open handoff was invisible at…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/start_new_backlog_prompt.md`, `GEMINI.md`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Coverage Ratchet Raised and the CSV Exporter Executed End to End
Id:         IMP-138
Why:        The coverage floors were still set against the 48/40/34/49 baseline, roughly four points under the post-render-test measurement, so a new untested module could absorb the render gains before the gate noticed.…
Changed:    `vitest.config.ts`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Ratchet Tests That Freeze the Pinned Legacy ID Lists
Id:         IMP-139
Why:        The pinned legacy lists made the opt-in gates sound, but nothing stopped the lists themselves from growing: appending a new entry ID to `LEGACY_*_ENTRY_IDS` exempts that entry from the contract without touching a verifier, so the gate…
Changed:    `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-11-28 — Store Entity CRUD and Backup Import Controllers
Id:         IMP-140
Why:        `src/hooks/useBarnStore.ts` was still 7,676 lines because every flat collection repeated the same write by hand: queue the mutation, look up the previous row, allocate a revision, persist, diff it into the outbox, reload, toast.…
Changed:    `src/hooks/workspaceStore/entityCrudController.ts`, `src/hooks/workspaceStore/backupImportController.ts`, `src/hooks/__tests__/entityCrudController.test.ts`, `src/hooks/__tests__/backupImportController.test.ts`, `src/hooks/useWorkspaceStore.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Barn Store Cascade Controllers and One Shared Slice-Port Bundle
Id:         IMP-141
Why:        The remaining store actions that touch more than one row (show legs, feed-batch allocations, reservation waitlist sync, task calendar export) still hand-rolled the whole queue/diff/reload sequence, and every one of the nine `use*` slices…
Changed:    `src/hooks/workspaceStore/entityCrudController.ts`, `src/hooks/workspaceStore/slicePorts.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/__tests__/entityCrudController.test.ts`, `src/hooks/useWorkspaceStore.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `docs/plans/handoff-modularity-reusability.yaml`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Retire the Domain Binary/Archive Compatibility Shims
Id:         IMP-142
Why:        `src/domain/binaryEncoding.ts` and `src/domain/importers/archiveAndCsvUtils.ts` were eight-line re-export shims kept alive for six callers plus three tests.…
Changed:    `src/domain/binaryEncoding.ts`, `src/domain/importers/archiveAndCsvUtils.ts`, `src/domain/importers/herdBossImporter.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/importers/csvColumnMapper.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Ledger Gates Reject Impossible Dates and Dangling Replacements
Id:         IMP-143
Why:        The gates checked that the ledger fields were present but never what they said: `decidedOn: 2026-13-45` rendered an impossible heading and passed both verifiers, and a `supersededBy: PRM-999` typo was accepted even though no such entry…
Changed:    `src/domain/ledgerContract.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/promptRegistry.test.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-11-28 — Diagnostics Panel Drops In-Flight Refreshes After Unmount
Id:         IMP-144
Why:        CI kept failing the render tests with `ReferenceError: window is not defined` from a state update dispatched by `DiagnosticsAndSupportPanel`, so a suite that passes locally would go red on an unrelated commit — the failure looked like the…
Changed:    `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-11-28 — Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port
Id:         IMP-145
Why:        The modularity handoff requires the layer checks to cover components and storage, but nothing measured how many UI files still load a storage module at runtime, so the UI decoupling milestone had no denominator and could regress silently.…
Changed:    `scripts/audit-layers.ts`, `scripts/ui-storage-coupling-budget.json`, `scripts/layer-allowlist.json`, `src/app/ports/installPrompt.tsx`, `src/components/PWAInstallButton.tsx`, `src/components/DeviceCapabilityCard.tsx`, `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/BarnSchedulerGantt.tsx`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/components/HealthReferencePanel.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/WipedStorageRecoveryModal.tsx`, `src/components/__tests__/pwaInstallPort.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions
Id:         IMP-146
Why:        Only the model layer and a handful of render surfaces were tested while 76 files carried zero executable coverage, so the app's largest screens, the JSON sanitizer defaults and the store mutations could regress without a single failing…
Changed:    `vitest.config.ts`, `src/domain/__tests__/modelsNormalizers.test.ts`, `src/domain/__tests__/crmReportsAndBackupSanitization.test.ts`, `src/components/__tests__/clientCrm.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/__tests__/printPreview.render.test.tsx`, `src/hooks/__tests__/workspaceStoreActions.test.tsx`, `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Move the Offline Ideas Backlog Behind an @app Port
Id:         IMP-147
Why:        The suggestions screen is a developer screen with no persistence logic of its own, yet it imported `loadCapturedIdeas`, `saveCapturedIdea`, `deleteCapturedIdea` and `clearCapturedIdeas` straight out of `src/storage/capturedIdeasStore`.…
Changed:    `src/app/ports/ideasBacklog.tsx`, `src/components/SuggestionsBacklogScreen.tsx`, `src/components/__tests__/suggestionsIdeasPort.render.test.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests
Id:         IMP-148
Why:        The remaining zero-coverage workspace screens (feed inventory, judge notebook) and the partially covered animal editor and HerdBoss importer were the largest cheap gaps left after IMP-146, and the global floors still sat a full point below…
Changed:    `vitest.config.ts`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/__tests__/animalEditor.render.test.tsx`, `src/domain/__tests__/herdBossImporter.test.ts`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Lift the Species Profile Save Out of useBarnStore
Id:         IMP-149
Why:        `useBarnStore` was still a 6,743-line function with no internal seam, so a change to the species editor paid the cost of the whole file and every branch touched the same merge surface.…
Changed:    `src/hooks/workspaceStore/useSpeciesProfileActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesProfileActions.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Give useBarnStore Section Banners and Move the Inline Return Closures Out
Id:         IMP-150
Why:        After the slice work, `useBarnStore` was still one unbroken 6.5k-line function: a reader had no way to see the seams while scrolling, and the frozen 200-key return literal still carried four closures (`clearStatusMessage`,…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/storeNoticeActions.ts`, `src/hooks/workspaceStore/useReservationSale.ts`, `src/hooks/__tests__/storeNoticeActions.test.ts`, `src/hooks/__tests__/reservationSale.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Route the Crash Surfaces Through an Injectable Diagnostics Port
Id:         IMP-151
Why:        The three surfaces that exist to survive a crash (`CrashErrorBoundary`, `DevelopmentErrorBoundary`, `AsyncErrorToastHost`) each imported the crash logger, the freeze coordinator or the off-thread bundle builder directly, so the recovery UI…
Changed:    `src/app/ports/diagnostics.ts`, `src/components/CrashErrorBoundary.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/AsyncErrorToastHost.tsx`, `src/components/__tests__/diagnosticsPort.render.test.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Developer Console and External Importer Render Coverage
Id:         IMP-152
Why:        The developer console carried 341 statements with zero executable coverage and the external importer panel sat at 24% even though both are screens a breeder opens to recover from a bad import or a storage problem.
Changed:    `vitest.config.ts`, `src/components/__tests__/developmentConsole.render.test.tsx`, `src/components/__tests__/externalImporterPanel.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`
Status:     active

## 2026-11-28 — Fail the Verify Suite on a Finished Handoff or Plan File
Id:         IMP-153
Why:        Finished plans and handoffs were meant to be deleted as they finished, but nothing enforced it: a completed handoff stayed in `docs/plans/` and came back on every startup as an `EXISTING INCOMPLETE:` notice, so the rule lived only in prose.
Changed:    `scripts/verify-plans.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Drain the Diagnostics Panel and Photo Compression Through @app Ports
Id:         IMP-154
Why:        `DiagnosticsAndSupportPanel` made twenty direct crash-logger calls and seven photo surfaces compressed uploads by importing `webImageOptimizer`, so the support bundle builder and every editor depended on storage modules they cannot render…
Changed:    `src/app/ports/diagnostics.ts`, `src/app/ports/imageOptimizer.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/AnimalPhotoGallery.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port
Id:         IMP-155
Why:        Four more screens still imported the crash logger directly: the developer console and the photo gallery for `logDiagnosticEvent`, the import hub for `emitAsyncErrorToast`, and the print preview for the dismiss/isMemory/log quartet.
Changed:    `src/app/ports/diagnostics.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/AnimalPhotoGallery.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Close the Component→Storage Coupling Ledger at Zero
Id:         IMP-156
Why:        The last 31 component→storage runtime edges still sat in the two hub screens and a handful of single-capability stragglers, so `scripts/ui-storage-coupling-budget.json` could never reach empty and the `/engine` extraction was blocked…
Changed:    `src/app/ports/storageProtection.ts`, `src/app/ports/localSyncChannels.ts`, `src/app/ports/offThreadWorkerClient.ts`, `src/app/ports/opfsStorage.ts`, `src/app/ports/deviceCapabilityDetector.ts`, `src/app/ports/backgroundFreezeCoordinator.ts`, `src/app/ports/pwaUpdateManager.ts`, `src/app/ports/storageProbes.ts`, `src/app/ports/photoHydration.ts`, `src/app/ports/weatherForecast.ts`, `src/app/ports/vetDocsFolder.ts`, `src/app/ports/feedTagOcr.ts`, `src/app/ports/pedigreeOcrScanner.ts`, `src/app/ports/passphraseCrypto.ts`, `src/app/ports/p2pLanChannel.ts`, `src/app/ports/webSqliteMaintenance.ts`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `scripts/ui-storage-coupling-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-28 — Mount the Memo, Wool, Mileage and Founder Species Panels
Id:         IMP-157
Why:        Four species workspaces that breeders open routinely — the memo pad, the wool harvest panel, the mileage/tax panel and the founder & heritability panel — carried zero executable statements, so their summaries and form transitions were only…
Changed:    `vitest.config.ts`, `src/components/__tests__/speciesPanels.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Lazy-Load the Home Species Screen Off the Boot Bundle
Id:         IMP-158
Why:        Every workspace route was already code-split except the one every launch renders first: `HomeSpeciesScreen` was still a static import in the boot-locked shell, so its tables, cards and species summaries were parsed and compiled as part of…
Changed:    `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Prove the Framework Layers Stand Alone Before Any /engine Extraction
Id:         IMP-159
Why:        The /engine milestone had one unproven claim left: that `src/engine`, `src/features` and `src/utils` could travel to a standalone package unchanged.…
Changed:    `scripts/rehearse-engine-extraction.ts`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/components/__tests__/printPreviewHelpers.test.ts`, `src/components/__tests__/parentPickerAndMemory.test.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/plans/handoff-modularity-reusability.yaml`
Status:     active

## 2026-11-28 — Mount the Health Reference and Settings Screens
Id:         IMP-160
Why:        The health reference library and the Settings & Sync screen were the two largest remaining modules with zero executable statements (~1,500 lines between them), even though settings is the screen every breeder visits at least once and the…
Changed:    `vitest.config.ts`, `src/components/__tests__/healthAndSettingsPanels.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph
Id:         IMP-161
Why:        The 688,280-byte `sql-wasm.wasm` build sat on every cold start: `webSqliteAdapter.ts` imported `sql.js` and `sql-wasm.wasm?url` at module scope, so rolldown put the 58 KB `vendor-sql` chunk in the modulepreload graph and the WASM download…
Changed:    `src/storage/webSqliteAdapter.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Mount the Reports, Journal and Bench Screens
Id:         IMP-162
Why:        Three daily-use workspaces — the printable reports catalog, the personal barn journal and the fast sequential entry bench — still had zero executable statements, so their species switching, filter selects and cage-walk queue were only ever…
Changed:    `vitest.config.ts`, `src/components/__tests__/reportsJournalBench.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner
Id:         IMP-163
Why:        The animal photo gallery, the first-run home screen and the cross-species migration modal were the last three component modules at zero executable statements, and the offline pedigree scanner was at 2% because nothing exercised its file…
Changed:    `vitest.config.ts`, `src/components/__tests__/photoHomeMigration.render.test.tsx`, `src/storage/__tests__/pedigreeOcrGuards.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Weather Client and the LAN WebRTC Transport
Id:         IMP-164
Why:        The opt-in weather client sat at 6% and the generic LAN WebRTC transport at 14%: both are the kind of code that only runs when a breeder is offline or pairing two devices on the same Wi-Fi, which is exactly when a silent regression is…
Changed:    `vitest.config.ts`, `src/storage/__tests__/weatherForecast.test.ts`, `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Protect Live Hosting From Any Dev Copy, Not Just This One
Id:         IMP-165
Why:        The hosting rules named one repository and one branch, so an agent working in a different dev copy could read them as “not about this tree” and delete `deploy-pages.yml`, retarget the Pages workflow or push to `release` — all of which are…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules`, `.roorules`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”
Id:         IMP-166
Why:        A browser-level network failure surfaced in the weather drawer as the raw `TypeError: Failed to fetch` for both Refresh and the city lookup, which reads like a bug in the app rather than a dropped connection.
Changed:    `src/storage/weatherForecast.ts`, `src/storage/__tests__/weatherForecast.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Render the Weather Drawer's Failed Refresh
Id:         IMP-167
Why:        IMP-166 fixed the copy in the storage layer and pinned it there, but nothing checked that the drawer actually renders that message or that the cached days survive the failure — a component change could have dropped either promise while the…
Changed:    `src/components/__tests__/weatherDrawer.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Move the Print-Stage Presenters Into the Document-Export Feature
Id:         IMP-168
Why:        The coupling milestone had one presenter extraction left unbuilt: `PrintPreviewModal` (2,228 lines) carried the pure print-document composition rules itself, so any other printable surface had to import a React component to reuse them.
Changed:    `src/features/document-export/printStagePresenters.ts`, `src/features/document-export/index.ts`, `src/utils/webFileActions.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreviewHelpers.test.ts`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-modularity-reusability.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Barn Scheduler Gantt Timeline
Id:         IMP-169
Why:        The drag-and-drop Gantt timeline sat at zero coverage: it is the only place a breeder nudges chore dates, applies smart escalations and reconciles a LAN outbox, and a regression there would look like chores silently moving or vanishing.
Changed:    `vitest.config.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Add a Pure Reminder Schedule Builder for On-Device Delivery
Id:         IMP-170
Why:        The app has no reminder implementation at all, and the first platform-ingress milestone needs the scheduling rules to exist before any delivery channel (service worker or WorkerManager) can transport them.
Changed:    `src/features/reminders/reminderSchedule.ts`, `src/features/reminders/index.ts`, `src/features/reminders/__tests__/reminderSchedule.test.ts`, `docs/plans/handoff-platform-ingress.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover Gantt Drag, Resize and Keyboard Rescheduling
Id:         IMP-171
Why:        IMP-169 covered the Gantt grid but left its pointer path untested: dragging a bar, resizing its start edge and arrow-key nudging are the gestures that actually write new chore dates, and a sign error there would move work silently.
Changed:    `vitest.config.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Gantt LAN Handshake Wiring
Id:         IMP-172
Why:        The Gantt drawer mounts the whole LAN pairing UI — offer code, answer code, connect, push outbox, shared folder — but every one of those handlers was unreachable in tests because jsdom has no WebRTC, so a mis-wired argument would have…
Changed:    `src/components/__tests__/schedulerGanttLan.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Add the Web Reminder Delivery Port and Persisted Opt-In
Id:         IMP-173
Why:        The schedule builder needs a channel: an opt-in that survives reloads, a permission handshake that never nags, and delivery that cannot double-fire when a tab is reopened — with the layering rule that `src/storage` may not import…
Changed:    `src/storage/reminderScheduler.ts`, `src/storage/__tests__/reminderScheduler.test.ts`, `src/app/ports/reminders.tsx`, `src/app/ports/__tests__/remindersPort.test.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Crash Logger Config, Toasts and Retention
Id:         IMP-174
Why:        The crash logger only got exercised incidentally, yet it decides what survives a dying tab: which messages are kept, how long, what a breeder sees as a toast, and whether the next boot reports an unclean exit.
Changed:    `vitest.config.ts`, `src/storage/__tests__/crashLogger.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Carry Reminders and Shared Files Across the Android Boundary
Id:         IMP-175
Why:        The web half of reminders and file ingress only matters if the shell can actually act on it: a phone must wake up for a reminder with the app closed, and a .json backup shared from another app must reach the app instead of being ignored.
Changed:    `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderNotifications.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderWorker.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `android-wrapper/app/src/main/AndroidManifest.xml`, `android-wrapper/app/build.gradle.kts`, `scripts/verify-android.ts`, `src/native/pedigreeBridge.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Crash Logger Boot Wiring and Memory Sampler
Id:         IMP-176
Why:        IMP-174 covered everything the crash logger does once an entry exists, but the one call that starts it — `installGlobalCrashHandlers()` in `src/main.tsx` — and the heap sampler it schedules were never executed in CI, so a broken listener…
Changed:    `vitest.config.ts`, `src/storage/__tests__/crashLoggerGlobals.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Folder READMEs Are Gated, Starting With `src/utils`
Id:         IMP-177
Why:        The layer READMEs are the map a reuser reads before extracting anything, and nothing kept them honest: `src/utils` had no README at all, a README could silently omit a module or cite a file that had been moved, and the reminders barrel…
Changed:    `src/utils/README.md`, `scripts/verify-readmes.ts`, `scripts/README.md`, `package.json`, `.github/workflows/ci.yml`, `src/features/reminders/index.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Every Layer Ships a README
Id:         IMP-178
Why:        IMP-177 only checked folders that already shipped a README, so `src/domain`, `src/app`, `src/components`, `src/hooks` and `src/native` — the half of the tree a contributor actually edits — had no map at all, and a citation could be…
Changed:    `src/domain/README.md`, `src/app/README.md`, `src/components/README.md`, `src/hooks/README.md`, `src/native/README.md`, `src/hooks/workspaceStore/README.md`, `src/storage/README.md`, `scripts/verify-readmes.ts`, `scripts/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Honour ?route= Deep Links and Ship Matching App Shortcuts
Id:         IMP-179
Why:        QR codes, app shortcuts and share targets all emit a ?route= deep link, but the app parsed it and then landed on the pinned species anyway — so every outward link silently went to the wrong screen.
Changed:    `src/domain/deepLinkRoutes.ts`, `src/domain/__tests__/deepLinkRoutes.test.ts`, `src/hooks/useWorkspaceStore.ts`, `vite.config.ts`, `android-wrapper/app/src/main/AndroidManifest.xml`, `android-wrapper/app/src/main/res/xml/shortcuts.xml`, `android-wrapper/app/src/main/res/values/strings.xml`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `docs/plans/handoff-platform-capabilities.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Import & Export Hub Backup and Restore Paths
Id:         IMP-180
Why:        The hub is where a breeder gets their barn out of the app and back in again, yet only the CSV exporter had ever executed: the JSON and ZIP downloads, the raw SQLite export, the encryption guard and the restore preview/confirm path were all…
Changed:    `vitest.config.ts`, `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Say Which Plan a Chat Is Actually Working On
Id:         IMP-181
Why:        Several chats share one repo and one docs/plans directory. A PENDING list that cannot tell "nobody is on this" from "someone is mid-flight" makes it impossible to know which handoff is safe to pick up.
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `GEMINI.md`, `prompts/master_system_prompt.md`, `scripts/verify-plans.ts`, `docs/plans/handoff-platform-capabilities.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Species Hub Blocks, Chore Views and Breeding Shortcuts
Id:         IMP-182
Why:        The species hub is the screen a breeder opens every morning, and the parts that were never executed are the parts they touch first: reordering the module cards, switching the chore list to the scheduler, and marking a palpation or a birth…
Changed:    `vitest.config.ts`, `src/components/__tests__/speciesDashboardHub.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Pedigree Explorer Depth, Zoom and Parent Assignment
Id:         IMP-183
Why:        The pedigree chart is the record breeders use to prove lineage, and the controls that build it had never been executed: the depth switcher, the zoom frame, the drill-down trail and the dialog that fills a missing parent.…
Changed:    `vitest.config.ts`, `src/components/__tests__/pedigreeExplorer.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Leave the Standalone Engine Package Unbuilt Until a Project Needs It
Id:         IMP-184
Why:        The next project does not need the framework gutted out of this repo, so packaging it now would buy ceremony without a consumer — while the readiness work that makes extraction cheap later is already done and gated.
Changed:    `ROADMAP.md`, `scripts/rehearse-engine-extraction.ts`, `scripts/verify-layers.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-28 — Pin A One-Line Chat Status In AGENTS.md
Id:         IMP-185
Why:        The owner tracks this work from the chat title on a phone, where a long, stale or missing title means re-reading a whole reply to learn what is happening.…
Changed:    `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Close Every Reply With The Next Owner Action
Id:         IMP-186
Why:        A reply that ends on a summary leaves the owner to work out whether anything is waiting on them — a token to add, a run to check, a decision to make — and the honest answer was usually buried in the middle of the prose or missing entirely.
Changed:    `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log
Id:         IMP-187
Why:        The herd list is the screen a breeder works in every day: the search box decides which animal is found, the bulk bar decides which records are archived or deleted, and the cage-side form is the only place a weight or a medication…
Changed:    `vitest.config.ts`, `src/components/__tests__/herdRegistry.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Exempt the Identity the Repository Declares for Itself From the PII Scan
Id:         IMP-188
Why:        The hygiene and preflight checks require every human name, email and personal handle to be scrubbed, but the repository has to author its own commits as somebody: a future audit following `core-hygiene.md` Track B literally would redact…
Changed:    `package.json`, `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Scan for Real Addresses and Contributor Identity, Not Just Names
Id:         IMP-189
Why:        Every check that guarded identity said only "personal legal names", so a street line, PO box, hometown, county or postal code — the owner's or a contributor's — could be committed without any check calling it PII, even though a real…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — One Hygiene List, With Preflight Pointing at It
Id:         IMP-190
Why:        The hygiene rules were copied into four separate prompts, so one policy change took four passes across five files and every pass could miss a copy — and a preflight step read on its own never saw a rule that had been added to…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Keep the PII Scan on Committed Content, Not User Records
Id:         IMP-191
Why:        The hygiene rules never said what they applied to, so the honest reading was "all data" — wrong in both directions: it left the shipped sample dataset unexamined as data, and it implied a breeder's own records were a problem, when holding…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `src/domain/promptRegistry.ts`, `PROMPT_CHANGES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track
Id:         IMP-192
Why:        The hygiene rules were a standalone prompt in `prompts/` that nothing enforced: only preflight pointed at them, and the one step that applied them (`attribution-audit`) sat on the release track, so an ordinary sweep never ran it — and this…
Changed:    `prompts/preflight/uni/run/core-hygiene.md`, `prompts/preflight/uni/run/read/core-hygiene-readme.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `prompts/preflight/uni/run/audit.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/human-review-needed.md`, `src/domain/promptRegistry.ts`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — List Every Prompt in the Directory, Including the Preflight Step Library
Id:         IMP-193
Why:        The Prompts Directory exists to show what prompts this repository has, but it only globbed the top level of `/prompts`. Every preflight step prompt lives under `prompts/preflight/uni/`, so twenty-two working prompts were invisible on that…
Changed:    `src/domain/promptsCatalog.ts`, `src/components/PromptsDirectoryScreen.tsx`, `vite.config.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run
Id:         IMP-194
Why:        The preflight had grown into a pile of loose files, step prompts, readmes, scripts, schemas and a template sitting directly in `prompts/preflight/`, mixed in with the prompts folder itself.…
Changed:    `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/pf-launcher-uni-readme.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/preflight.config.json`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `package.json`, `.github/workflows/preflight.yml`, `AGENTS.md`, `.github/WORKFLOWS_GUIDE.md`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Cover the Economics Ledger, Yield and Project-Book Tabs
Id:         IMP-195
Why:        The economics workspace is the money record: what a litter cost, what a harvested pen returned, and what a 4-H book owes its reader. Every one of its tables, filters and two-step deletes was unexecuted, so a filter that hid a receipt or a…
Changed:    `vitest.config.ts`, `src/components/__tests__/economicsLedger.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Bring @types/node Up To The Installed Node Major
Id:         IMP-196
Why:        The types package trailed the runtime by two majors (`@types/node` 22 while the toolchain runs Node 24), so anything touching `node:fs`, `node:path` or the ACAO/preview tooling was typed against APIs two generations old.…
Changed:    `package.json`, `package-lock.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts
Id:         IMP-197
Why:        A judge reads this screen to know which bids are still open, which contracts are unsigned, what the weekend actually paid, and who the host club secretary is.…
Changed:    `vitest.config.ts`, `src/components/__tests__/judgeNotebook.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client
Id:         IMP-198
Why:        A copy of this repository could not run beside another dev server. `npm run dev` pinned `--port=3000` in the script, which overrode `vite.config.ts`, so a busy port silently moved the listener to 3001 while the config, the docs and the…
Changed:    `package.json`, `vite.config.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-28 — Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots
Id:         IMP-199
Why:        The installed app could only receive a backup through its own file picker, so tapping a backup in a file manager or sharing one from another app did nothing even though the manifest already advertised shortcuts and deep links.
Changed:    `vite.config.ts`, `src/sw.ts`, `src/domain/shareTargetInbox.ts`, `src/app/ports/incomingFile.tsx`, `src/components/ImportExportHubScreen.tsx`, `public/screenshots/app-wide.png`, `public/screenshots/app-narrow.png`, `MODULES.md`
Status:     active

## 2026-11-28 — Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab
Id:         IMP-200
Why:        The feed ledger is the only record of which mill lot went into which pen, so a filter that hid a low-stock or recall-flagged batch, a delete that fired without confirmation, or a recall note that saved as the wrong flag would quietly break…
Changed:    `vitest.config.ts`, `src/components/__tests__/feedLedger.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row
Id:         IMP-201
Why:        Three pushes in a row landed after another writer had already taken the next improvement id, and each round cost a fetch, a merge and a renumber.…
Changed:    `src/domain/improvementRegistry.ts`, `scripts/verify-improvements.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Animal Editor Status Transitions, Listing, Guards and Delete
Id:         IMP-202
Why:        The animal editor is where a rabbit becomes sold, deceased or culled, where it is listed in the showcase, and where a pedigree link or a reused tattoo is either caught or silently written.…
Changed:    `vitest.config.ts`, `src/components/__tests__/animalEditor.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff
Id:         IMP-203
Why:        The platform-capabilities handoff finished with one milestone nobody in this environment could run — the native app lock — plus ingress code that had only been inspected inside a build, never exercised in an installed browser.…
Changed:    `docs/plans/handoff-platform-device-verification.yaml`
Status:     active

## 2026-11-28 — Prove the Storage Quota, Abort and Web-Lock Fallback Paths Adversarially
Id:         IMP-204
Why:        Storage recovery was the one failure area with real code and no adversarial proof: the helper that retries after QuotaExceededError was tested, but the callers that decide which cache gets purged, which write counts as primary, and whether…
Changed:    `src/storage/__tests__/quotaRecovery.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Prove Every Historical SQLite user_version Migrates Forward
Id:         IMP-205
Why:        The schema has grown to v9, but the migration gate had only ever been proven from v0 on a single table: no test built a database at the versions between, so a version that silently skipped the add-column pass — or a column whose default…
Changed:    `src/storage/__tests__/schemaMigrations.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Pin the Native Bridge Wire Contract in One Executable Spec
Id:         IMP-206
Why:        The phone and desktop bridge protocol was written down three times in prose — the Android wrapper README, the Apple bridge contract and the iOS storage contract — but nothing executed it, so a frame shape, a reply id or an origin rule…
Changed:    `src/engine/bridge/__tests__/bridgeConformance.test.ts`, `src/native/pedigreeBridge.test.ts`, `scripts/verify-android.ts`, `apple-wrapper/BRIDGE_CONTRACT.md`, `ios-wrapper/BRIDGE_CONTRACT.md`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Prove the PWA Update Governor State Machine
Id:         IMP-207
Why:        The update governor decides when a deployed release replaces the running app, but only the happy path was ever asserted: a waiting worker surfaced, one controllerchange reload, a pinned policy, a revoked release and a schema jump.…
Changed:    `src/storage/__tests__/pwaUpdateManager.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Turn the Bundle Budgets Into Hard Measured Ratchets
Id:         IMP-208
Why:        `verify:chunks` only failed on a new circular chunk import, so the other ways a release gets slower shipped silently: one more chunk per feature, one more static edge, a lazy chunk quietly pulled into the boot path, a fat chunk, or a…
Changed:    `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Redact the Support Bundle Before It Leaves the Device
Id:         IMP-209
Why:        The support bundle is built to be e-mailed to a maintainer, but the only scrubbing on the way out was base64-image removal and truncation. A log line carrying a breeder’s e-mail, a phone number, an absolute folder path or a passphrase…
Changed:    `src/domain/supportBundle.ts`, `src/storage/__tests__/supportBundleRedaction.test.ts`, `src/storage/__tests__/crashLoggerRetention.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the Print Preview Option Rails, Logo Upload and File-Action States
Id:         IMP-210
Why:        Every printable pedigree, binder and cage card leaves through the print preview modal, and its rails are the last place a breeder can fix an orientation, a colour preset, a barn logo or a batch layout before committing paper.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/printPreview.controls.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths
Id:         IMP-211
Why:        The CRM workspace is where a buyer becomes a waitlist rank, a hold becomes a deposit, and a deposit becomes a completed sale with a printable agreement.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/clientCrm.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Move Every Coverage Floor Up to What the Suite Actually Holds
Id:         IMP-212
Why:        The global floors were cut when the developer console and the importer panel had no tests at all, and the per-area floors were one point under the numbers of that older run.…
Changed:    `vitest.config.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-depth.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Write Down What Every Depth Gate Fails On
Id:         IMP-213
Why:        The handoff added a gate per concern — bundle ceilings, coverage floors, the Android bridge spec check, and a registry invariant for every new suite — but the only place that said which gate fails on what was the handoff itself, which is…
Changed:    `docs/decisions/0002-platform-depth-gates.md`, `docs/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-28 — Cover the External Importer Staging Guards and Review Queue
Id:         IMP-214
Why:        The external importer is the only door through which another app’s records enter the barn, and the review queue is where a breeder decides what to overwrite, archive or attach.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions
Id:         IMP-215
Why:        The diagnostics panel is where a breeder recovers from a wedged database, a full disk or a lost session, and where a support bundle copies private barn data off the device.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Rename the App to The Free Pedigree Project
Id:         IMP-216
Why:        The project was renamed, so every place the old display name appeared — app UI, page title and social metadata, About dialog, settings, exports, docs and the Android store listing — had to read The Free Pedigree Project instead.
Changed:    `index.html`, `src/App.tsx`, `src/app/appConfig.interface.ts`, `src/components/AboutModal.tsx`, `public/404.html`, `metadata.json`, `package.json`, `README.md`, `AGENTS.md`, `fastlane/metadata/android/en-US/full_description.txt`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Clear the Old Brand From Identifiers, Metadata and Download Names
Id:         IMP-217
Why:        A sweep for the old name turned up four places the rename missed because the string was not always written cleanly: a JSX sentence split across two lines, an iCalendar producer id with no space, the app slug, and the filenames and…
Changed:    `src/components/development/RuntimeSyncWorkspace.tsx`, `src/app/pedigreeAppWiring.ts`, `src/app/appConfig.interface.ts`, `src/domain/importers/csvStarterTemplate.ts`, `src/storage/vetDocsFolder.ts`, `src/storage/localSyncChannels.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/__tests__/binder.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Move Persisted Storage and Export Names to the New Brand
Id:         IMP-218
Why:        The rename deliberately stopped at the display layer, so the app still opened databases under the old brand and wrote backups headed with the old tag prefix.…
Changed:    `src/domain/formatTags.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProtection.ts`, `src/storage/cloudAppFolderSync.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/opfsStorage.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/cloudAppFolderSync.ts`, `src/domain/supportBundle.ts`, `src/domain/suggestionsBacklog.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/p2pSyncProtocol.ts`, `src/features/backup-vault/portableVault.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Clip Internal Identifiers Down to the Content-Neutral Pedigree Token
Id:         IMP-219
Why:        The owner drew the line at anything a user sees: a download name keeps the full brand, but every identifier only the app or the browser reads — databases, locks, channels, format tags, the app slug, folder-picker ids, calendar identity…
Changed:    `src/domain/formatTags.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/crashLogger.ts`, `src/storage/storageProtection.ts`, `src/storage/cloudAppFolderSync.ts`, `src/storage/p2pLanChannel.ts`, `src/storage/opfsStorage.ts`, `src/storage/vetDocsFolder.ts`, `src/app/appConfig.interface.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/calendarExport.ts`, `src/domain/encryptedExport.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/cloudAppFolderSync.ts`, `src/domain/supportBundle.ts`, `src/domain/suggestionsBacklog.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvementRegistry.ts`, `src/domain/p2pSyncProtocol.ts`, `src/features/backup-vault/portableVault.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/README.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Take the Barn Binder Export Down to the Content-Neutral Binder
Id:         IMP-220
Why:        The owner is stripping their own content out of the codebase so the framework can eventually be published on its own. The printable export was still called the "Barn Binder", a name built from a livestock word, so it comes down to plain…
Changed:    `src/domain/binder.ts`, `src/domain/__tests__/binder.test.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/exporters/registry.ts`, `src/domain/pedigreeCalculator.ts`, `src/domain/__tests__/carrierGenetics.test.ts`, `src/domain/__tests__/exportersRegistry.test.ts`, `src/domain/__tests__/showResults.test.ts`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreviewFileActions.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/README.md`, `src/domain/improvements/registry-part-05.ts`, `EXTRACTION_INVENTORY.md`, `fastlane/metadata/android/en-US/full_description.txt`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names
Id:         IMP-221
Why:        With the printable export renamed, the owner asked for every remaining barn-named feature module that is not the store to be clipped too, so the scary application-state rename is the only barn work left.…
Changed:    `src/domain/alerts.ts`, `src/domain/bench.ts`, `src/domain/journal.ts`, `src/domain/scheduler.ts`, `src/components/BenchScreen.tsx`, `src/components/JournalScreen.tsx`, `src/components/SchedulerGantt.tsx`, `src/domain/__tests__/alerts.test.ts`, `src/domain/__tests__/bench.test.ts`, `src/domain/__tests__/journal.test.ts`, `src/domain/__tests__/scheduler.test.ts`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `src/components/__tests__/schedulerGanttLan.render.test.tsx`, `src/domain/models.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/README.md`, `src/components/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-barn-store-rename.yaml`
Status:     active

## 2026-11-29 — Catch the Calendar Metadata and Store-Contract Filenames the Earlier Renames Missed
Id:         IMP-222
Why:        The owner spotted two leftovers the sweep had walked past: the calendar export still carried the full product name in its iCalendar metadata and a `barn-task` UID prefix, and the store-contract test, snapshot and doc still had barn in…
Changed:    `src/domain/calendarExport.ts`, `src/app/pedigreeAppWiring.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/alpha3ModularWiring.test.ts`, `src/domain/exporters/registry.ts`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`, `docs/contracts/store-contract.md`, `scripts/verify-contract-changelog.ts`, `scripts/README.md`, `src/hooks/README.md`, `src/hooks/workspaceStore/README.md`, `src/hooks/workspaceStore/storeFacades.ts`, `README.md`, `docs/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-barn-store-rename.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Sweep the Framework Layers for Livestock Terms and Close the Plural Bypass
Id:         IMP-223
Why:        Before the store work starts, the owner asked for one more pass over the non-content layers for animal and livestock vocabulary that is not the word barn — rabbitry, stable, the common species names — in case something leaked in before the…
Changed:    `src/engine/index.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current
Id:         IMP-224
Why:        The owner suspected the LEGACY_ entries were tied to legacy-browser or older-device support and asked for a deep dive before deciding. If they were not, the duplicate envelope constants were to collapse to one format that becomes the…
Changed:    `src/app/pedigreeAppWiring.ts`, `src/domain/encryptedExport.ts`, `src/domain/syncAndExports.ts`, `src/features/backup-vault/portableVault.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot
Id:         IMP-225
Why:        The owner explained that "core" was adopted for the framework and engine layers when modularity work began, before the possible Core Pedigree offshoot made the word a brand risk.…
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/engine/primitives/index.ts`, `src/domain/moduleCatalog.ts`, `src/components/HelpDocumentationModal.tsx`, `scripts/list-modules.ts`, `vite.config.ts`, `scripts/chunk-cycle-allowlist.json`, `AGENTS.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Stop the Development Screen Refreshing State After It Has Gone
Id:         IMP-226
Why:        The full coverage run of the naming sweep exited non-zero on two unhandled rejections instead of a failing test, and an unhandled rejection must not be waved through as flakiness.
Changed:    `src/components/DevelopmentScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary
Id:         IMP-227
Why:        With the framework sweep finished, the owner picked `workspace` as the neutral word for the application-state layer and asked to start the store rename with the slices that do not touch `useBarnStore.ts`, which another chat still owns.
Changed:    `src/index.css`, `src/components/PrintPreviewModal.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/domain/syncAndExports.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/binder.ts`, `src/domain/batchPrint.ts`, `src/domain/breederShowcase.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/showDocuments.ts`, `src/storage/README.md`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Give the Evans Pedigree Export Its Own File-Name Builder
Id:         IMP-228
Why:        The owner asked for the Evans naming convention to be fixed, leaving the output verification for another day.
Changed:    `src/domain/syncAndExports.ts`, `src/domain/exporters/registry.ts`, `src/domain/__tests__/syncAndExports.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Delete the Pre-Rename Encrypted Envelope Reader
Id:         IMP-229
Why:        IMP-224 kept the pre-rename envelope tag because an older encrypted backup might exist somewhere. The owner stated that nobody has ever been in possession of an encrypted file from this app, which removes that premise.
Changed:    `src/domain/encryptedExport.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Breeding Logger, Litter Ledger and Outcome Workflow
Id:         IMP-230
Why:        Breeding is the screen that decides which animals are paired, when a litter is due, what gets recorded in the herd and which chores are scheduled after a birth.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/breedingScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Rename the Application-State Model Cluster to the Workspace Vocabulary
Id:         IMP-231
Why:        With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/opfsStorage.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Pages Publishes Only On A Manual Press, So No Push Can Publish
Id:         IMP-232
Why:        The owner does not want a push to the development trunk to publish the half-finished build real people are served: AI Studio can only write to `main`, so `main` is always in the middle of something.
Changed:    `.github/workflows/deploy-pages.yml`, `docs/WORKFLOW_DEPLOYMENT.md`
Status:     active

## 2026-11-29 — Rename the Application-State Model Cluster to the Workspace Vocabulary
Id:         IMP-233
Why:        With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/workspaceBackupParsing.ts`, `src/domain/syncOutbox.ts`, `src/domain/inputSanitization.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/opfsStorage.ts`, `src/components/HomeSpeciesScreen.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     superseded by IMP-231

## 2026-11-29 — Rename the State Hook and Its Slices to the Workspace Vocabulary
Id:         IMP-234
Why:        Last slice of the rename: the hook that owns every action, its 28 slice files and the types consumers annotate with were still called the barn store, and the contract gate hard-coded the old filename.
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `src/hooks/__tests__/storeContract.test.ts`, `src/hooks/__tests__/storeContract.keys.json`, `src/hooks/__tests__/workspaceStoreIntegration.test.tsx`, `docs/contracts/store-contract.md`, `src/domain/improvements/registry-part-05.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — One Node.js Version: `.nvmrc` Feeds Every Workflow
Id:         IMP-235
Why:        Repeated attempts to move the app to Node 26 kept finding Node 22 still in place; the owner asked what was still calling 22 and why.
Changed:    `.nvmrc`, `package.json`, `.github/workflows/ci.yml`, `.github/workflows/preflight.yml`, `.github/workflows/release.yml`, `.github/workflows/build-android-apk.yml`, `.github/workflows/security-audit.yml`, `.github/workflows/reusable-build.yml`, `.github/workflows/reusable-android-apk.yml`, `.github/workflows/reusable-release.yml`
Status:     active

## 2026-11-29 — Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder
Id:         IMP-236
Why:        The health reference library is how a breeder reaches a trusted manual, opens a vet PDF that lives outside the app, and remembers that folder is not in the barn backup.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/healthReferencePanel.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Point the Architecture Docs at the Current Type and Adapter Names
Id:         IMP-237
Why:        The rename is only finished if the documents a new contributor reads first describe the code that exists now; two of them still named types that no longer exist and one named an interface that never did.
Changed:    `ARCHITECTURE.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-29 — Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo
Id:         IMP-238
Why:        Photos are the part of an import a breeder sees immediately, and the HerdBoss staging path — manifest rows, inline `Photo` columns, folder tokens, suffix matching, deferred attachments — was the last large uncovered block in…
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/importers/herdBossRunState.ts`, `src/domain/__tests__/herdBossPhotoStaging.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover HerdBoss Re-Import Merges and the Breeder Vocabulary
Id:         IMP-239
Why:        Every other HerdBoss suite imports into an empty barn. The path that actually runs for a breeder who re-exports and re-imports is the merge preview: the importer must recognise the animal already in the barn, keep its id instead of…
Changed:    `src/domain/__tests__/herdBossMergePreview.test.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Species Schedule Editor, Milestone Rules and Breed Overrides
Id:         IMP-240
Why:        This modal is the only place a breeder can change a species gestation and weaning offsets, rename the birth/sex/offspring vocabulary, edit the master task milestone rules and add per-breed overrides.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/speciesEditorModal.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary
Id:         IMP-241
Why:        Owner decision, on the record: nothing but temporary data has ever been entered and the first real herd goes in only after alpha 3 is tagged, so the persisted names can move now, in the one window where no live record exists, instead of…
Changed:    `src/storage/sqliteSchema.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/sqliteSnapshotReaders.ts`, `src/storage/__tests__/schemaMigrations.test.ts`, `src/storage/__tests__/postImportHardening.test.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/models.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Workspace Store Pedigree Neighborhood Load
Id:         IMP-242
Why:        `useWorkspaceStore` is the largest uncovered file in `src/` (1,776 statements dark) and the coverage row that owns it was reassigned here when the `/engine` and use-barn chats closed.…
Changed:    `src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Exclude the Diagnostics Ledger From the Precache and Cache It on First Use
Id:         IMP-243
Why:        Owner instruction: keep the app running lean and pre-optimised in case it is ever exposed. The ledger is a developer-monitoring surface, not a livestock feature, and a slower first open of it is accepted.…
Changed:    `vite.config.ts`, `src/sw.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes
Id:         IMP-244
Why:        The Backup Sync folder is where a copy of each expiring vault backup lands before the local one is pruned, so its four actions decide whether an off-device copy exists.…
Changed:    `src/hooks/__tests__/backupSyncFolderActions.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets
Id:         IMP-245
Why:        The developer console is the last line of defence when storage, sync or an update misbehaves, and every button on it talks to a port a real browser can refuse or throw from.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/developmentScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Growth, Rate of Gain and Litter Survival Lab
Id:         IMP-246
Why:        The growth lab is the only screen that charts rate of gain across animals and reports dam and sire litter survival, and it writes the species goal curve.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the personal barn journal timeline, editor and exports
Id:         IMP-247
Why:        The journal is where a breeder records kindlings, show prep and health notes, and it is the only screen that can rewrite an entry in place from the timeline.…
Changed:    `vitest.config.ts`, `scripts/chunk-budget.json`, `src/components/__tests__/journalScreen.deep.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Finish the content-word sweep: Workspace, Facility and Bench everywhere
Id:         IMP-248
Why:        The storage layer had already been renamed to workspace, but the product still read like the original rabbitry: the entry screen was Barn Bench, the settings said Barn Identity, backups announced a Barn, exports and calendar events…
Changed:    `src/App.tsx`, `index.html`, `vite.config.ts`, `src/app/appConfig.interface.ts`, `src/domain/models.ts`, `src/domain/bench.ts`, `src/domain/journal.ts`, `src/domain/sqliteRowMappers.ts`, `src/domain/sqliteRowWriters.ts`, `src/domain/backupArchive.ts`, `src/domain/syncAndExports.ts`, `src/domain/calendarExport.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/themePalette.ts`, `src/domain/facilityBoard.ts`, `src/domain/sampleData.ts`, `src/storage/webSqliteAdapter.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks
Id:         IMP-249
Why:        A chore sent to a calendar has three possible destinations — a downloaded .ics file, the system calendar app, or the breeder's Google Calendar — and the consequences of getting it wrong only surface later, at the appointment the breeder…
Changed:    `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Reword the copy the vocabulary sweep left stiff
Id:         IMP-250
Why:        A browser walk of the renamed screens showed places where Workspace had landed on a physical thing or stacked three synonyms: the Bench called a pen row a "Workspace Row / Section", the feed form offered "General Facility", onboarding…
Changed:    `src/App.tsx`, `src/components/BenchScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/JournalScreen.tsx`, `src/components/ClientCrmScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/domain/pedigreePrintStyles.ts`, `src/domain/models.ts`, `src/domain/reportGenerators.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Platform Import Write and the Archived Herd Bundle Restore Paths
Id:         IMP-251
Why:        Two store paths can silently lose a breeder record set. The external-import write is the only step between a reviewed preview and the barn, and the archived herd bundle actions hold the last copy of an offloaded herd — restoring,…
Changed:    `src/hooks/__tests__/platformImportApply.test.tsx`, `src/hooks/__tests__/archivedHerdBundles.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover the Photo Footprint Measurement and Cleanup Actions
Id:         IMP-252
Why:        Photos are the largest thing a barn stores, and the Recovery panel offers four actions against them: measure, drop the ones no animal owns, recompress the oversized ones, and swap full-resolution payloads for their thumbnails.…
Changed:    `src/hooks/__tests__/photoMaintenanceActions.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Register the native file ingress the shell already implements
Id:         IMP-253
Why:        Opening a backup, an import bundle or a database with Pedigree from Files, or sharing one from another app, did nothing at all: the installed APK answered only the launcher intent.…
Changed:    `android-wrapper/app/src/main/AndroidManifest.xml`, `scripts/verify-android.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-platform-device-verification.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Chore Completion, Rescheduling and Care-Log Writes
Id:         IMP-254
Why:        The daily loop is ticking chores off, moving them to another day and writing care history. A care entry that carries a weight or a leg updates the animal in the same write, so a half-finished save would leave the chore list, the log and…
Changed:    `src/hooks/__tests__/taskAndCareLogWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Delta Operation Merge and the Wiped-Recovery Actions
Id:         IMP-255
Why:        Delta sync is how another device reaches this barn, and the wiped-recovery panel is what a breeder sees when the database came back empty. Applying a delta twice must not double-apply it, and starting fresh has to say plainly what it…
Changed:    `src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Cover Species Removal and Animal Migration
Id:         IMP-256
Why:        Removing a species profile or moving animals between species rewrites which profile every animal belongs to. The dangerous cases — a species that still holds records, the last species left — have to be refused before anything is written,…
Changed:    `src/hooks/__tests__/speciesAdminWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Retire the Pre-Rename Brand Spellings
Id:         IMP-257
Why:        The project used to carry an older brand name. A partial rename had already moved the display name and most internal ids onto the content-neutral `pedigree` token, but the storage databases, format tags, vault tag, OCR boilerplate list and…
Changed:    `src/domain/formatTags.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/p2pSyncProtocol.ts`, `src/domain/importers/pedigreeOcrParser.ts`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/storage/crashLogger.ts`, `src/storage/capturedIdeasStore.ts`, `src/domain/README.md`, `src/domain/improvements/registry-part-05.ts`, `vite.config.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Gate the Retired Pre-Rename Brand Spelling
Id:         IMP-258
Why:        IMP-257 removed the last of the old two-token brand from storage keys, format tags, the vault tag, OCR and sync, but nothing stopped a later edit from typing the old name back in.…
Changed:    `scripts/verify-naming.ts`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md`
Status:     active

## 2026-11-29 — Cover the Diagnostics Repairs and Species Cleanup Writes
Id:         IMP-259
Why:        The repair, reconnect and cache-purge buttons are what a breeder presses when the database looks wrong, and the sample-herd and wipe buttons are what they press when the data is wrong.…
Changed:    `src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `vitest.config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-29 — Finish the Pre-Rename Cleanup and Strip It From Every Artifact
Id:         IMP-260
Why:        The owner confirmed there is no pre-existing database, print or export anywhere, so nothing needs backward compatibility. That removed the last justification for the compatibility readers left in the tree and for the retired spelling still…
Changed:    `src/domain/namingPolicy.ts`, `src/domain/__tests__/namingPolicy.test.ts`, `scripts/verify-naming.ts`, `src/storage/localSyncChannels.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `docs/decisions/0003-retire-pre-rename-storage-names.md`, `CHANGELOG.md`
Status:     active

## 2026-11-29 — Chunk Budgets Get Measured Headroom for the Registry
Id:         IMP-261
Why:        `verify:chunks` passed only because every budget sat exactly on its measured value: largest chunk 676 KiB against a 676 cap, precache 7,171 KiB against 7,171, boot 31 chunks / 1,189 KiB against the same.…
Changed:    `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Clip Long Prose in the Two Generated Ledgers
Id:         IMP-262
Why:        `IMPROVEMENTS.md` reached 605 KiB of rendered prose for 238 entries and `PROMPT_CHANGES.md` 24 KiB for 21, most of it multi-sentence motivation and rationale repeated on every entry, which makes the log unreadable on the device it is read…
Changed:    `src/domain/ledgerContract.ts`, `src/domain/improvementRegistry.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-11-29 — Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec
Id:         IMP-263
Why:        The feed-inventory CSV export defined its own RFC-4180 escaper, so a supplier name, lot note or brand typed as `=HYPERLINK(...)` reached a spreadsheet as a live formula while every other export in the app neutralised it.…
Changed:    `src/engine/codecs/csvCells.ts`, `src/engine/codecs/textFormats.ts`, `src/engine/primitives/sanitization.ts`, `src/domain/feedInventory.ts`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Give the App Shell One Spelling per Route Name
Id:         IMP-264
Why:        `src/App.tsx` spelled each of the 18 screen ids as a bare string at every navigation site: 53 `setRoute(...)` calls, 56 `route ===`/`!==` comparisons, the keyboard-shortcut map, both navigation tables and three species shortcuts.…
Changed:    `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Unify the Three Drifted ISO Date Parsers
Id:         IMP-265
Why:        `parseIsoUtcMs` existed three times — growth analytics, pedigree analytics and report generators — with three validations; the report copy skipped `.trim()`, so a padded date parsed in analytics but not in reports.
Changed:    `src/domain/models.ts`, `src/domain/growthAnalytics.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/reportGenerators.ts`, `src/domain/__tests__/modelsDateParsing.test.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Collapse Ten Species-Switch Reset Effects Into One Hook
Id:         IMP-266
Why:        Ten screens hand-copied the same "reset local state when the active species changes" effect, each resetting a different field set, and three carried `eslint-disable-line react-hooks/exhaustive-deps` because their reset read values it never…
Changed:    `src/utils/useSpeciesReset.ts`, `src/components/BenchScreen.tsx`, `src/components/FacilityPenBoard.tsx`, `src/components/CoatExplorerSandbox.tsx`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/PairingComparisonMatrix.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Classify the Comment-Only Catches That Stated No Reason
Id:         IMP-267
Why:        The audit counted 245 comment-only `catch` blocks in the persistence and diagnostics layer; the ones whose comment did not say why swallowing was safe were the short list nobody had read.…
Changed:    `src/engine/codecs/archiveAndCsvUtils.ts`, `src/engine/storage/lanWebRtcTransport.ts`, `src/engine/storage/opfsStream.ts`, `src/storage/opfsStorage.ts`, `src/storage/webImageOptimizer.ts`, `src/utils/webFileActions.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Gate Every Optional Storage Member Behind a Capability Flag
Id:         IMP-268
Why:        `IStorageAdapter` declared `batch`, `beginTransaction`, `flush` and `close` as optional, so OPFS and the native bridge simply lacked them and the next caller would get a silent no-op instead of an error.…
Changed:    `src/engine/storage/storageAdapter.interface.ts`, `src/engine/storage/browserStorageAdapters.ts`, `src/engine/storage/nativeBridgeStorageAdapter.ts`, `src/engine/storage/sqliteWasmStorageAdapter.ts`, `src/engine/storage/resilientStorageAdapter.ts`, `src/engine/storage/__tests__/storageOperationParity.test.ts`, `src/storage/webSqliteAdapter.ts`, `src/app/pedigreeAppWiring.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — One Engine Page Shell for 21 Export Documents
Id:         IMP-269
Why:        The audit found `return `<!DOCTYPE html>` 21 times across 12 domain modules: every printable export re-typed the doctype, head, charset/color-scheme meta, title, style and body wrapper by hand, so charset spelling, meta order and…
Changed:    `src/engine/render/htmlDocument.ts`, `src/engine/render/__tests__/htmlDocument.test.ts`, `src/domain/showDocuments.ts`, `src/domain/syncAndExports.ts`, `src/domain/reportGenerators.ts`, `src/domain/batchPrint.ts`, `src/domain/judgeNotebook.ts`, `src/domain/journal.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/breederShowcase.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/alternativeCertificates.ts`, `src/domain/binder.ts`, `src/domain/economicsLedger.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Split the Care-Log Mutations Out of the Workspace Store
Id:         IMP-270
Why:        `useWorkspaceStore` is a 6,101-line function returning 187 keys, and every fix around it is risky because one edit can move any of them. The care-log block is the clearest first seam: three mutations that share one animal weight/leg…
Changed:    `src/hooks/workspaceStore/useCareLogActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/careLogActions.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — One Move Rule for Species Cards and Species-Hub Blocks
Id:         IMP-271
Why:        Reordering a species card and reordering a block on the species hub were two copies of the same eight-line up/down/top computation, living two hundred lines apart inside the 5,900-line store function.…
Changed:    `src/hooks/workspaceStore/useSpeciesOrdering.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesOrdering.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Settings Writes Leave the Store Function
Id:         IMP-272
Why:        Every settings toggle in the app ran through one callback that carried the whole write protocol inline: revision bump, adapter write, outbox diff, pedigree-depth mirror, snapshot ref update, render-state update and toast.…
Changed:    `src/hooks/workspaceStore/useSettingsActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/settingsActions.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Species Profile Writes Get Their Own Slice
Id:         IMP-273
Why:        Saving a target-weight curve, saving a memo pad and deleting a species were three near-identical inline write protocols in the store, and the delete path mixed user-facing guards with cleanup that is easy to forget (clearing a landing pin…
Changed:    `src/hooks/workspaceStore/useSpeciesProfileWrites.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesProfileWrites.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Ledger Prose Stops Moving the Code Budgets
Id:         IMP-274
Why:        Every recorded fix adds its prose to the improvement registry, and because that chunk counted as code, every fix also needed a measured raise of `largestChunkKiB` and `precacheKiB`.…
Changed:    `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-29 — Emit Each Registry Part as Its Own Lazy Data Chunk
Id:         IMP-275
Why:        The data-chunk split stopped ledger prose from moving the code budgets, but the whole ledger still arrived in one chunk when diagnostics opened. The parts should load as their own chunks so no single file carries every entry and the data…
Changed:    `vite.config.ts`, `scripts/chunk-budget.json`
Status:     active

## 2026-11-30 — The Suggestions Backlog Protection Is Now a Checked Invariant
Id:         IMP-276
Why:        The backlog was marked never-delete with a line-1 flag and a prose note, but nothing failed if a sync or cleanup pass dropped them; `verify:plans` only ever saw an empty backlog. The protection was a comment, not a check.
Changed:    `docs/plans/suggestions-backlog.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Crash Log Stays Capped While the App Is Open
Id:         IMP-277
Why:        The 500-entry and 3/7/14-day crash-log caps looked enforced, but only at boot and on a settings change, so an app left open for days kept appending to IndexedDB with nothing pruning it. A "bounded" log was bounded by the next restart.
Changed:    `src/storage/crashLogger.ts`, `src/storage/__tests__/crashLoggerWritePruning.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Species Backups and Migration Leave the Store Function
Id:         IMP-278
Why:        Downloading one species as a dated ZIP and moving animals to another species were the last two species-wide actions still inline in the 5,900-line store hook, so the only way to test either without a mounted React store was an end-to-end…
Changed:    `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesBackupAndMigration.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-30 — Entity Adapters and Their CRUD Calls Leave the Store Function
Id:         IMP-279
Why:        The animal, photo and cage write paths were still wired by hand inside the 5,700-line store hook: three adapter facades, the two animal CRUD sub-hooks and the conflict-alert acknowledgements sat between the species migration block and the…
Changed:    `src/hooks/workspaceStore/useEntityAdapters.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/entityAdapters.test.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-30 — Breeding Writes and the Task Save Leave the Store Function
Id:         IMP-280
Why:        The breeding section of the store hook still wired the six-method breeding adapter by hand, called `useBreeding`, and carried the task save with its calendar hand-off, so the one place a new chore is offered to Google Calendar was only…
Changed:    `src/hooks/workspaceStore/useBreedingAndTasks.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/breedingAndTasks.test.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`, `docs/code-spaghetti-audit.md`
Status:     active

## 2026-11-30 — Workspace Store Split: Species Purges and Task Calendar Surface
Id:         IMP-281
Why:        Q7 of the code-spaghetti audit left `useWorkspaceStore` as one 6,030-line function, and the coverage handoff still had three species-purge actions no test file named.…
Changed:    `src/hooks/workspaceStore/useSpeciesDataActions.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/speciesDataActions.test.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`
Status:     active

## 2026-11-30 — Workspace Store Split: Shows, Collections and Sync Surface
Id:         IMP-282
Why:        The last three groups still inside `useWorkspaceStore` were the show/feed writes, the dozen record collections that all share one save/delete shape, and every device-transfer action.…
Changed:    `src/hooks/workspaceStore/useShowAndFeedActions.ts`, `src/hooks/workspaceStore/useCollectionActions.ts`, `src/hooks/workspaceStore/collectionFinanceActions.ts`, `src/hooks/workspaceStore/collectionBackupImportActions.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`, `docs/README.md`
Status:     active

## 2026-11-30 — Module Status Is the Single Visibility Gate for Screens, Routes and Chunks
Id:         IMP-283
Why:        The module registry listed which modules ship, but nothing read it: flipping a module to `hidden` left its navigation item, keyboard shortcut, shortcut-help row, footer hint, dashboard card, hub block and lazy route chunk all reachable.
Changed:    `src/app/appConfig.ts`, `src/app/README.md`, `src/engine/primitives/appConfig.ts`, `src/domain/deepLinkRoutes.ts`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `docs/plans/hydrogen_module_gating.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Pages Publication Pipeline Is a Gated Invariant, Not Prose
Id:         IMP-284
Why:        In the home repository this code publishes the live Pages site on `release`, and `deploy-pages.yml` is Bun-only because an npm/Node switch broke Pages builds before.…
Changed:    `scripts/verify-pages-publication.ts`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Storage Housekeeping Is Its Own Store Slice
Id:         IMP-285
Why:        The photo-footprint, health-repair and database-reset actions are the most destructive code in `useWorkspaceStore`, each writing behind a safety backup, yet they sat inline in the god hook and only the diagnostics panel calls them.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts`, `src/hooks/__tests__/diagnosticsMaintenance.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Species Selection Is a Derived, Tested Slice
Id:         IMP-286
Why:        The species view every screen consumes was derived inline in `useWorkspaceStore` across two banner sections, so the isolation rules — which route counts as outside a species, which records belong to it, which animal gets a COI figure —…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSpeciesSelection.ts`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/hooks/__tests__/speciesSelection.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Any Registered Module Can Be Hidden, Framework or Content
Id:         IMP-287
Why:        The owner needs to ship a build with half-finished modules switched off while the code stays in place, so the hiding unit cannot reserve some ids — every registration, framework or content, route-backed or not, has to answer to `status:…
Changed:    `src/app/appConfig.ts`, `src/App.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Backup Hydration Is Its Own Tested Slice
Id:         IMP-288
Why:        Backup status, export hydration, the native-vault mirror and the pre-destructive safety snapshot sat in the store between the species derivation and the pedigree lookup.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useBackupExports.ts`, `src/hooks/__tests__/backupExports.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Pedigree Lookup Is Its Own Slice
Id:         IMP-289
Why:        Loading a pedigree walked three storage tiers inline in the store — the adapter recursion, the bounded LRU of ancestors and the OPFS archive bundles — and the same function also drove the branch-ancestor check.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/usePedigreeLookup.ts`, `src/hooks/__tests__/pedigreeLookup.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window
Id:         IMP-290
Why:        The diagnostics store promised 3/7/14-day retention while two of its own writers filled it: the 30-second heap sampler logged a fresh warning on every tick above 75%, and the 5-minute verbose heartbeat was persisted as a `memory` entry, so…
Changed:    `src/storage/crashLogger.ts`, `src/domain/supportBundle.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/CrashErrorBoundary.tsx`, `src/storage/__tests__/crashLoggerRetention.test.ts`, `src/storage/__tests__/crashLoggerGlobals.test.ts`, `src/domain/__tests__/supportBundle.test.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `docs/code-spaghetti-audit.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Framework Capabilities Are Gated Inside the Hub and Settings
Id:         IMP-291
Why:        The owner ships builds with half-finished import/export, sync and calendar capabilities switched off, so hiding one of those modules has to remove its panels, tabs and buttons — not just its route — or a shelved feature stays runnable from…
Changed:    `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/App.tsx`, `src/components/SchedulerGantt.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/components/__tests__/schedulerGantt.render.test.tsx`, `docs/code-spaghetti-audit.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Store Facades Get Their First Consumer
Id:         IMP-292
Why:        The nine store facades covered the whole store surface and were imported by nothing, so App.tsx still wired the species dashboard field by field and the only record of which store key feeds which callback lived in that boot-locked file.…
Changed:    `src/components/speciesDashboardStoreProps.ts`, `src/App.tsx`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

## 2026-11-30 — Backup File Transfers Are Their Own Slice
Id:         IMP-293
Why:        The last four backup entry points — platform import apply, SQLite export, pre-restore inspection and SQLite import — were inline in a store that already delegated every backup meta, rolling copy and sync action.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts`, `src/hooks/__tests__/backupFileTransfers.test.ts`, `src/hooks/workspaceStore/README.md`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Admin Page: The Hide List Read Back as a Chart
Id:         IMP-294
Why:        Before publishing a Pages release the owner flips modules to `hidden` in `src/app/ModuleHider.ts` so half-finished work ships dark, but nothing showed what the registry actually contained: the id list, what each module does, whether it is…
Changed:    `src/components/AdminScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/app/adminModuleReference.ts`, `src/app/__tests__/adminModuleReference.test.ts`, `src/app/ModuleHider.ts`, `src/app/README.md`, `src/components/README.md`, `src/components/SettingsAndSyncScreen.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Hide List Becomes the Module Hider, With a Written Contract
Id:         IMP-295
Why:        One concept had four names — `appConfig.ts`, `APP_MODULES` with `status: hidden`, `isModuleEnabled` / `isAppRouteEnabled`, and “the hide list” in the new Admin copy — so the owner could not recall what it was called and a second hide…
Changed:    `src/app/ModuleHider.ts`, `src/app/README.md`, `src/app/adminModuleReference.ts`, `src/app/index.ts`, `src/app/pedigreeAppConfig.ts`, `src/app/pedigreeAppWiring.ts`, `src/App.tsx`, `src/components/AdminScreen.tsx`, `src/components/HerdScreen.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `vite.config.ts`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Admin Owns the Prompts Directory and the Suggestion Backlog
Id:         IMP-296
Why:        The owner wants the admin surfaces to be one switch: with the module that holds the Admin pages hidden, the Prompts Directory and the Suggestion Backlog should go with it, together with anything else that is only for their own use or a…
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/app/__tests__/moduleHider.test.ts`, `src/App.tsx`, `src/components/AdminScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Herd Registry Props Builder, and Tests for the Facade Seam
Id:         IMP-297
Why:        The herd registry was the second screen wired field by field in `src/App.tsx` — 37 attributes, three of them adapters and a settings patch — and the first builder had no test, so the two things a type cannot catch there (which species name…
Changed:    `src/components/herdScreenStoreProps.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/App.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

## 2026-11-30 — The OPFS Leaf Helpers Skip the App Facade
Id:         IMP-298
Why:        The structural-debt handoff names `opfsTempStream` as the single module behind most of the circular chunk edges, because every storage consumer that only wanted `isOpfsSupported` or the safe close/flush helpers imported the Pedigree…
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/archiveAndImport.worker.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Verify Sweep Runs the Suite Once, Locally and in CI
Id:         IMP-299
Why:        `npm run verify` ran the whole vitest suite as `npm test` and then again inside `verify:coverage`, and `ci.yml` repeated the same pair, so every sweep spent about half its time executing the same files twice for one coverage number.
Changed:    `.github/workflows/ci.yml`, `package.json`, `AGENTS.md`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Plan Status Is One Line, Not a Name List
Id:         IMP-300
Why:        The owner reads the chat title and the first lines on a phone, half a screen wide. The startup status listed every open plan filename on every reply, which cost tokens each turn and still left one question unanswered: which handoff is this…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `scripts/verify-plans.ts`, `GEMINI.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Diagnostics Show Their Retention and Honor a Saved Support Address
Id:         IMP-301
Why:        The capability existed but nothing surfaced it: the panel showed a stored-log count with no cap or window beside it, the support address field was discarded on every panel reload, a cleared pressure band left the last warning dangling, and…
Changed:    `src/storage/crashLogger.ts`, `src/domain/supportBundle.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/storage/__tests__/crashLogger.test.ts`, `src/domain/__tests__/supportBundle.test.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Sync Outbox and Conflict Log Can No Longer Grow Forever
Id:         IMP-302
Why:        Both IndexedDB stores in the zero-cloud sync path were append-only with no ceiling: a device that kept syncing collected every operation and every conflict, and each append or read materialised the whole store.
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/__tests__/localSyncChannelsCaps.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Milestones Are Progress Notes, Not Stopping Points
Id:         IMP-303
Why:        The handoff policy read as a checkpoint: agents paused at each milestone to run the full gates and commit, and the backlog gate was being read as a project-wide lock instead of the owner intake rule.
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `GEMINI.md`, `prompts/resume_backlog_plan_prompt.md`, `prompts/start_new_backlog_prompt.md`, `docs/plans/suggestions-backlog.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Developer Console Props Builder
Id:         IMP-304
Why:        The developer console is the one screen that can overwrite, repair and purge the whole workspace, and its wiring was the longest block left in `src/App.tsx`: 36 attributes spanning six facets of the store.…
Changed:    `src/components/developmentScreenStoreProps.ts`, `src/App.tsx`, `src/components/README.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`, `docs/plans/handoff-store-facade-adoption.yaml`
Status:     active

## 2026-11-30 — Screens Reach the Store Only Through the Facades
Id:         IMP-305
Why:        The store facades were advice, not a rule: a component could still import `useWorkspaceStore` for a type or a key no facade claimed, so the seam depended on reviewers noticing. The owner asked for it to be enforceable.
Changed:    `src/hooks/workspaceStore/storeFacades.ts`, `scripts/verify-facades.ts`, `package.json`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/herdScreenStoreProps.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Last App Config Compat Shim Is Gone
Id:         IMP-306
Why:        `src/app/pedigreeAppConfig.ts` was a 22-line re-export of `@app/ModuleHider` kept for pre-registry importers; after the Module Hider rename it was the only remaining double name for the same registry.
Changed:    `src/app/ModuleHider.ts`, `src/hooks/useWorkspaceStore.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/app/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Import and Export Formats Are Separate Modules
Id:         IMP-307
Why:        The owner hides half-finished formats one at a time. A single document-export or csv-exporter switch took five unrelated formats with it, so a broken Evans import could only be shelved by hiding every spreadsheet and JSON import too.
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/components/ImportExportHubScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/domain/importers/registry.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`, `docs/code-spaghetti-audit.md`, `src/domain/improvements/registry-part-05.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Two Static Audits Are Preflight Steps, Not Pasted Text
Id:         IMP-308
Why:        The structural and low-RAM audits existed only as prompt text pasted into a chat, so every run invented its own scope, output path and wording — and a read-only audit is exactly the kind of step that must not start from scratch each time.
Changed:    `prompts/preflight/uni/run/spaghetti-audit.md`, `prompts/preflight/uni/run/memory-audit.md`, `prompts/preflight/uni/run/read/spaghetti-audit-readme.md`, `prompts/preflight/uni/run/read/memory-audit-readme.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/pf-launcher-uni-readme.md`, `src/domain/promptsCatalog.ts`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Module Unit Has Its Own Page
Id:         IMP-309
Why:        The owner asked for the module chart to leave the Admin page and become a page of its own, linked from the Admin tool list, with a quick jump to the framework and content halves — the Admin page was carrying a full registry table it could…
Changed:    `src/components/ModuleReferenceScreen.tsx`, `src/components/AdminScreen.tsx`, `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/App.tsx`, `vite.config.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/domain/improvementRegistry.ts`, `src/components/README.md`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Post-Alpha-3 Agent-Platform Ergonomics Handoff: Per-Entry Registry Files, Gate-Chain Parity, and Run-Sized Slices
Id:         IMP-310
Why:        Put every follow-up into one handoff, size its checkpoints for whichever agent platform runs it, and stop the concurrent-chat merge treadmill at its cause before starting the work.
Changed:    `docs/plans/handoff-repo-ergonomics.yaml`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `IMPROVEMENTS.md`, `MODULES.md`, `scripts/chunk-budget.json`
Status:     active

## 2026-11-30 — Report Body Switch Split into 28 Named Report Builders
Id:         IMP-311
Why:        The audit backlog flagged `buildReportBody` as a single 2,475-line function, and it was one: a 28-case switch whose cases ran 48 to 128 lines each, so every reader and every diff had to page through all 28 report templates to see one.
Changed:    `src/domain/reportGenerators.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-311.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Rescue Dump Streams Rows Instead of Holding Every Store
Id:         IMP-312
Why:        The memory audit found the corruption-recovery dump taking the single largest allocation in the app at the worst possible moment: a low-RAM phone already failing a migration, where an out-of-memory here strands the very data the dump…
Changed:    `src/storage/opfsStorage.ts`, `src/engine/storage/opfsStream.ts`, `src/engine/primitives/crypto.ts`, `src/storage/__tests__/opfsStorage.test.ts`, `src/engine/__tests__/storageAndCrypto.test.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-312.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Sweep/CI Parity Gate, verify:build Aggregate, and the Two Gates CI Never Ran
Id:         IMP-313
Why:        Make the sweep and CI prove the same thing, without pinning another string that a rename or a comment can satisfy.
Changed:    `scripts/verify-sweep-parity.ts`, `package.json`, `.github/workflows/ci.yml`, `docs/plans/handoff-repo-ergonomics.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — One normalizeRecordStamps Helper Replaces Five Copied Stamp Blocks
Id:         IMP-314
Why:        The spaghetti audit found the same six-line `_rev` / `createdAt` / `updatedAt` coercion copied five times across journal, judge notebook and mileage normalisers, so a change to the stamp rule had five places to miss.
Changed:    `src/domain/models.ts`, `src/domain/journal.ts`, `src/domain/judgeNotebook.ts`, `src/domain/mileageTaxLog.ts`, `src/domain/__tests__/recordStamps.test.ts`, `src/domain/improvements/entries/imp-314.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Every Format Off Still Leaves the Native Backup Doors
Id:         IMP-315
Why:        The owner ships builds with every import and export format switched off, so the one thing that must never disappear with them is the app’s own JSON, ZIP and SQLite backup and restore.…
Changed:    `src/app/ModuleHider.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/components/__tests__/backupExportSurfaces.render.test.tsx`, `src/domain/__tests__/alpha3ModularWiring.test.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/entries/imp-315.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `docs/code-spaghetti-audit.md`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Generated Registry Index & Regenerated Ledgers: The Append Collision Stops at the Last Shared Line
Id:         IMP-317
Why:        Finish the per-entry write path: two chats still had to add their import and symbol to the one hand-maintained entries/index.ts, and every landing still hand-resolved the generated ledger, MODULES.md and the chunk budget.
Changed:    `scripts/registry-entries.ts`, `scripts/install-git-hooks.mjs`, `scripts/post-git-merge.sh`, `.gitattributes`, `.githooks/post-merge`, `.githooks/post-rewrite`, `src/domain/improvements/entries/imp-317.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/README.md`, `src/domain/improvementRegistry.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The SQLite Migration Rescue Streams Its Tables Instead of SELECT * Into Memory
Id:         IMP-318
Why:        The memory audit rerun found the same peak-allocation shape one engine over: when `applySchemaMigrations` throws, the SQLite path ran `SELECT * FROM animals` and `SELECT * FROM species_profiles` through `queryObjects`, so both tables were…
Changed:    `src/storage/sqliteSnapshotReaders.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/__tests__/sqliteSnapshotReaders.test.ts`, `src/domain/improvements/entries/imp-315.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Settings Says Which Build You Are Running
Id:         IMP-319
Why:        The owner could not tell a freshly opened build from the old copy a service worker or a stale preview was still serving, and asked for a small version entry at the very top of Settings that admits when the site is out of date.
Changed:    `src/components/AdminBuildStamp.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `vite.config.ts`, `src/components/README.md`, `src/components/__tests__/adminBuildStamp.render.test.tsx`, `src/domain/improvements/registry-part-05.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Snapshot Reload Earns Its Own Slice
Id:         IMP-320
Why:        Q7 is splitting the 200-key workspace store into one module per behaviour. Snapshot reload was the largest block left inside the hook: two reload paths, a cross-tab subscription, the prior-use sentinel and the freeze/visible trim, all…
Changed:    `src/hooks/workspaceStore/useSnapshotReload.ts`, `src/hooks/__tests__/snapshotReload.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/improvements/registry-part-02.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Idle Backup and Export Canary Leave the Store
Id:         IMP-321
Why:        The same Q7 pass needs the last self-contained background effect out of `useWorkspaceStore`: the idle monthly OPFS backup and the export canary scheduler, which reach nothing else in the hook except the snapshot, the in-flight guard, the…
Changed:    `src/hooks/workspaceStore/useIdleMaintenance.ts`, `src/hooks/__tests__/idleMaintenance.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/domain/improvements/registry-part-02.ts`, `src/hooks/workspaceStore/README.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Reserve the Next Improvement Id Against Main Before Writing the Entry
Id:         IMP-322
Why:        Five pushes in one evening were rejected, and every fetch-merge-rebuild round ended with the registry entry force-renumbered because two chats had picked the same next free id.…
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/types.ts`, `scripts/improvement-id.ts`, `scripts/registry-entries.ts`, `src/domain/improvements/claims/README.md`, `src/domain/improvements/claims/IMP-322.json`, `src/domain/improvements/entries/imp-322.ts`, `src/domain/improvements/README.md`, `AGENTS.md`, `package.json`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Tool Signs Its Own Phase Exit
Id:         IMP-323
Why:        The owner pointed out that freebuff is named in both the Phase A and Phase B brackets and is meant to pass through both in one run, yet every run restarted at the top of Phase A.…
Changed:    `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/preflight-state.mjs`, `prompts/preflight/uni/scripts/sweep-status.mjs`, `prompts/preflight/uni/scripts/state-facts.mjs`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/__tests__/preflightPhasePassthrough.test.ts`, `src/domain/improvements/entries/imp-323.ts`, `src/domain/improvements/entries/index.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Sync Stores Read by Cursor, and the Copy Toast Clears Its Timer
Id:         IMP-325
Why:        The memory audit listed three `getAll()` reads in the sync layer: the outbox read, the conflict-log trim that read every payload before deciding what to delete, and the conflict review list handed to an operator screen.…
Changed:    `src/storage/localSyncChannels.ts`, `src/components/FeedLedgerScreen.tsx`, `src/storage/__tests__/localSyncChannelsCaps.test.ts`
Rejected:   Capping the outbox read instead of its write-side trim: a short read followed by a rewrite would drop pending operations a delta file never carried.
Status:     active

## 2026-11-30 — Suite Isolation Trial Measured and Kept Off: 59s Faster, 16 Files Share Module State
Id:         IMP-326
Why:        Take the two S3 items to a measured decision rather than a half-built change, and leave the numbers where the next run will look.
Changed:    `vitest.config.ts`, `docs/plans/handoff-repo-ergonomics.yaml`, `IMPROVEMENTS.md`
Status:     superseded by IMP-619

## 2026-11-30 — Unused Exports Dropped From the Thirteen Modules That Held the Most
Id:         IMP-327
Why:        The audit backlog claimed roughly 155 dead exports. That number was never measured, so the first job was to count them: an export whose name appears in no other module of `src/` or `scripts/`, and which no `export *` barrel re-exports, is…
Changed:    `src/domain/cloudAppFolderSync.ts`, `src/domain/geneticsEngine.ts`, `src/domain/alerts.ts`, `src/domain/healthReference.ts`, `src/domain/native/pedigreeBridge.ts`, `src/domain/breedingCalendar.ts`, `src/domain/pedigreeAnalytics.ts`, `src/domain/developmentGuardrails.ts`, `src/domain/growthAnalytics.ts`, `src/domain/improvements/entries/imp-323.ts`, `src/domain/improvements/entries/index.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Dead-Export Sweep Finished: Every Unreachable Name Is Module-Private
Id:         IMP-328
Why:        The earlier slice only took the thirteen modules holding eight or more unreachable exports, which left 344 names in 141 modules still advertising themselves as shared API.…
Changed:    `src/domain/backupVault.ts`, `src/domain/carrierGenetics.ts`, `src/domain/pairingMatrix.ts`, `src/domain/improvements/entries/imp-328.ts`, `src/domain/improvements/entries/README.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — Device Capability Engine Pinned by Tests
Id:         IMP-330
Why:        The audit backlog named modules no test refers to. This one decides which device tier the app believes it is running on, and therefore how much data it keeps and which images it compresses, so a quiet mistake here shows up as a slow…
Changed:    `src/engine/__tests__/deviceCapabilityProfile.test.ts`, `src/domain/improvements/entries/imp-329.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — Hidden Modules Leave the Build, Not Just the Menu
Id:         IMP-331
Why:        Hiding a module took its screens off the app but still shipped and precached its code; the owner asked for hidden modules to be left out at build time, so a hidden screen costs nothing and cannot be served offline.
Changed:    `src/app/moduleHiderIds.ts`, `src/app/ModuleHider.ts`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `vite.config.ts`, `package.json`, `.github/workflows/ci.yml`, `src/app/adminModuleReference.ts`, `src/components/ModuleReferenceScreen.tsx`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/app/README.md`, `scripts/README.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-11-30 — Claim Handoffs Per Chat and Score Quiet Holds Free
Id:         IMP-332
Why:        After the merge-collision work, the owner asked which handoffs were free and got the honest but useless answer that the repo could only see markers: a plan with no `held_by:` might still be someone’s, and a hold left by a chat that walked…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `docs/plans/claims/handoff-component-decomposition.json`, `docs/plans/claims/handoff-merge-collisions.json`, `docs/plans/claims/handoff-opfs-storage.json`, `docs/plans/claims/handoff-repo-ergonomics.json`, `src/domain/improvements/claims/IMP-332.json`, `src/domain/improvements/entries/imp-332.ts`, `GEMINI.md`, `AGENTS.md`, `package.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Store Split Ends Where the Contract Begins
Id:         IMP-333
Why:        Batch 3 of the Q7 workspace-store split: close the series instead of queueing another round. What remained after the reload, idle and shell-effect extractions is state, wiring and the return literal — slicing further would move the…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/claims/IMP-333.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Close the Workspace Store Split at the Wiring Boundary
Id:         IMP-334
Why:        The Q7 store split had one step left, and it was deliberately not another slice: with the snapshot reload and the shell effects already out, what remained was state, ports, wiring and the return literal.…
Changed:    `src/hooks/workspaceStore/README.md`, `src/hooks/__tests__/storeSliceBoundary.test.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSyncOutbox.ts`, `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts`, `src/hooks/__tests__/cloudOAuthCallbackEffect.test.tsx`, `docs/plans/handoff-workspace-store-slices.yaml`, `src/domain/improvements/claims/IMP-334.json`, `src/domain/improvements/entries/imp-334.ts`, `scripts/chunk-budget.json`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Hold a Parent Handoff and Its Secondary Plans Together
Id:         IMP-335
Why:        Claims fixed the case where nobody had reserved a plan, but not the case where one chat splits a large project into a second handoff: the parent could be released or go quiet while its child was still open, so another chat could pick the…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `GEMINI.md`, `src/domain/improvements/claims/IMP-335.json`, `src/domain/improvements/entries/imp-335.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — OPFS Leaf Pinned by Fake-Handle Tests
Id:         IMP-336
Why:        IMP-298 repointed every OPFS consumer at the engine leaf and left that module with no test at all, so the code that decides whether a large export survives a full disk was the least proven path in storage.…
Changed:    `src/engine/storage/__tests__/opfsStream.test.ts`, `docs/plans/handoff-opfs-storage.yaml`, `src/domain/improvements/entries/imp-336.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Improvement Ledger Stays Append-Only: Rolling Churn Section Declined
Id:         IMP-337
Why:        With the granularity floor landed, one option from that review was still open: a rolling section that would collapse the older `workflow-polish` and `ci-tooling` entries into a single re-written block, on the theory that meta entries are…
Changed:    `prompts/master_system_prompt.md`, `src/domain/improvements/README.md`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `src/domain/improvements/granularity.ts`, `IMPROVEMENTS.md`
Rejected:   A rolling churn section for `workflow-polish` and `ci-tooling` in `IMPROVEMENTS.md` — older entries in those two categories collapsed into one block that is rewritten as new meta work lands. Declined on the repo's own terms: it rewrites the presentation of appended history, which the append-only rule forbids; it cannot be hand-kept, because `regen-ledgers.ts` renders the whole file and `verify:improvements` fails on any drift; and it does not reduce the measured cost — entries per commit and id collisions — which the granularity floor and `claims/` already address. The only compliant form is a deterministic block produced by the renderer, and nothing has asked for one.
Status:     active

## 2026-11-30 — Land on Main Before Asking for the Next Handoff
Id:         IMP-338
Why:        The close-out line kept ending with an offer to start another handoff, which read as if the run were finished while its work still had to be pushed and merged.…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `AGENTS.md`, `GEMINI.md`, `src/domain/improvements/claims/IMP-338.json`, `src/domain/improvements/entries/imp-338.ts`, `IMPROVEMENTS.md`
Status:     superseded by IMP-383

## 2026-11-30 — Alpha 3 Notes Stop Claiming the Unbuilt QR Exchange
Id:         IMP-339
Why:        The Alpha 3 changelog, store notes, in-app release notes, architecture guide and roadmap all said device-to-device QR exchange had shipped. Nothing in `src/` can scan or receive a QR code — only generate one — so a release built on those…
Changed:    `CHANGELOG.md`, `public/version.json`, `fastlane/metadata/android/en-US/changelogs/2.txt`, `docs/ARCHITECTURE_GUIDE.md`, `README.md`, `ROADMAP.md`, `src/app/adminModuleReference.ts`, `src/engine/primitives/qrCodec.ts`, `src/domain/qrCode.ts`, `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `docs/plans/handoff-platform-device-verification.yaml`, `docs/plans/handoff-structural-debt.yaml`, `docs/plans/handoff-engine-extraction.yaml`, `docs/plans/handoff-v3-pin-readiness.yaml`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-11-30 — Hidden-Module Releases Pass Their Gates and Report What Still Ships
Id:         IMP-340
Why:        The next release hides six or seven modules, and the measured 7-id build failed `verify:chunks` on a boot chunk leaving the closure while the omission gate stayed silent about a hidden module that has no route.…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/hidden-omission-plan.ts`, `scripts/verify-hidden-omission.ts`, `src/app/ModuleHider.ts`, `src/components/ModuleReferenceScreen.tsx`, `src/app/moduleHiderIds.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `scripts/README.md`, `ROADMAP.md`, `artifacts/hidden-judge-lands-on-all-species.png`
Status:     active

## 2026-11-30 — Granularity Advice Compares Working Files, Not Ledger Bookkeeping
Id:         IMP-341
Why:        An audit of the day the granularity floor landed showed the advisory naming pairs that had nothing to do with each other: IMP-276 (suggestions-backlog protection) "shares 50% of its files" with IMP-185 (the chat status line).…
Changed:    `src/domain/improvements/granularity.ts`, `src/domain/__tests__/granularity.test.ts`, `src/domain/improvements/README.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Rejected:   Scoring by containment (`shared / smaller file list`): it held the store-split pair IMP-278 ~ IMP-270 at 0.60, but on 2026-11-30 it also flagged 22 pairs, including old entries with no shared outcome (IMP-283 ~ IMP-074 at 0.67, where IMP-074 is nine days older). Jaccard over working files at 0.5 keeps the clusters this audit cares about with far less noise, so the simpler metric was kept.
Status:     active

## 2026-11-30 — Boot Relock, Handoff Index, Generated Inventory Counts and Sweep Hygiene: the S4 Tools
Id:         IMP-342
Why:        Remove the four manual steps the plan named, each of which had already produced a wrong number in the repo, and make their rules gates instead of prose.
Changed:    `scripts/relock-boot.ts`, `scripts/handoff-list.ts`, `scripts/verify-inventory.ts`, `scripts/verify-sweep-hygiene.ts`, `scripts/README.md`, `package.json`, `.github/workflows/ci.yml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Photo Hydration Needs Ids, and the Vault Backup Streams Instead of Stringifying Twice
Id:         IMP-343
Why:        The memory audit's last snapshot WARNs: an id-less photo hydration read every full-resolution data URL in one map, and the vault path held two or three serialized copies of a photo-bearing snapshot (stringify, then hash over a fresh UTF-8…
Changed:    `src/engine/primitives/jsonStream.ts`, `src/engine/primitives/crypto.ts`, `src/engine/storage/opfsStream.ts`, `src/storage/opfsTempStream.ts`, `src/storage/opfsStorage.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/storageAdapter.ts`, `src/domain/backupVault.ts`, `src/engine/__tests__/jsonStream.test.ts`, `src/domain/__tests__/backupVault.test.ts`, `src/storage/__tests__/pedigreeLazyFetch.test.ts`
Rejected:   Capping the id-less photo reads to a page: a partially hydrated map silently looks complete to the caller, so the unbounded mode was removed instead of bounded.
Status:     active

## 2026-11-30 — OPFS Vault Retention Pinned at Its Boundary
Id:         IMP-344
Why:        The vault already had cap tests for monthly, pre-upgrade and recovery dumps, but nothing pinned the boundary itself (exactly at the cap, one past it), nothing exercised the pre_reset kind, and the exported MAX_* constants looked…
Changed:    `src/storage/__tests__/opfsStorage.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — V4 List Schedules Claim Safety And A Handoff Landing Check
Id:         IMP-345
Why:        A review of this project’s follow-ups found two that should be done immediately after the Alpha 3 tag: registry claim safety (prune deletes a claim by number, so a live reservation below the newest id can vanish;…
Changed:    `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Rejected:   Adding either item to the Alpha 3 tag: the pin is one row from done, its constraints forbid new work, and its numbers must come from gates run on the tag commit — so landing tooling now would invalidate the verified tree to ship something no user can see. A new planning document was rejected too: the milestone registry is already where the V3 triage shelved work, and a second list would drift from it.
Status:     active

## 2026-11-30 — A Quiet Hold Is Adoptable and a Live Hold Has an Owner
Id:         IMP-346
Why:        The owner read the two gaps in plain English and said the first one already drove them nuts: `verify:plans` scores a claim past the eight-hour window free and puts it back in the free list, but `claim` still refused with "claimed by X —…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `docs/plans/claims/README.md`, `GEMINI.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Ledger Render Takes Prose From a Resolved Map, Byte-Identical
Id:         IMP-347
Why:        The synchronous render was the blocker the previous handoff recorded: prose cannot move behind a dynamic import while the ledger renderer reads it off the entry. Establish the contract first, prove it changes nothing, then move data.
Changed:    `src/domain/improvements/types.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/components/DiagnosticsAndSupportPanel.tsx`, `docs/plans/handoff-registry-prose-split.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Make the Site Crawlable: Static First Paint, Real Links, Clean Crawl Surface
Id:         IMP-348
Why:        A crawlability audit measured the shipped site the way a search engine does and found the crawl preflight closing both steps as OK while the shell carried one character of body text, the app offered no link for a crawler to follow, and a…
Changed:    `index.html`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `scripts/siteIdentity.ts`, `vite.config.ts`, `public/robots.txt`, `public/llms.txt`, `public/sitemap.xml`, `public/404.html`, `src/components/__tests__/moduleGating.render.test.tsx`, `EXTRACTION_INVENTORY.md`, `prompts/preflight/uni/reports/crawl-audit.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/improvements/claims/IMP-348.json`, `src/domain/improvements/entries/imp-348.ts`
Status:     active

## 2026-11-30 — The Chat Title Names The Topic, Then The Plan
Id:         IMP-349
Why:        The owner keeps the chat title in step from a phone, and a free-form `STATUS:` line made that a rewrite every turn: the topic of the work was buried inside a step description, and the plan file the chat was working through sat on the line…
Changed:    `AGENTS.md`, `src/domain/improvements/entries/imp-349.ts`, `scripts/chunk-budget.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — A Wiped or Corrupted Herd Comes Back Instead of Vanishing
Id:         IMP-350
Why:        The browser SQLite file is the only copy of a breeder’s herd, and the ways it can go wrong all look the same on screen: a missing blob, a corrupted header, another tab’s newer write, or the browser having wiped the site’s storage.…
Changed:    `src/storage/__tests__/webSqliteAdapterRecovery.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-350.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Silent Startup Repairs Reach The Disk
Id:         IMP-351
Why:        After the first screen paints the store keeps working on the herd: it repairs a parent link that points at an animal that is gone, trims old resolved sync conflicts, asks the browser for a permanent storage lock and reloads the herd when…
Changed:    `src/hooks/__tests__/deferredMaintenanceEffects.test.tsx`, `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-351.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Herd Survives a SQLite That Will Not Start
Id:         IMP-352
Why:        Sometimes the SQLite engine itself will not start: a blocked WASM fetch, a truncated download, a machine too short of memory to compile the module.…
Changed:    `src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts`, `src/storage/__tests__/webSqliteAdapterCollections.test.ts`, `src/storage/webSqliteAdapter.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-352.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Backup Sync Folder Answers Before It Writes
Id:         IMP-353
Why:        The Backup Sync folder is the one place the app writes outside its own sandbox, and the status around it is easy to get wrong: a folder that was never picked, a permission the browser took back after a restart, and a write that failed all…
Changed:    `src/storage/__tests__/localSyncChannelsFolderSync.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-353.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade
Id:         IMP-354
Why:        A show result edits the animal that earned the legs, a feed allocation consumes the lot it was charged to and can top up the cage, and the biosecurity purge deletes tag photos while keeping the lot numbers.…
Changed:    `src/hooks/__tests__/showAndFeedActions.test.ts`, `vitest.config.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-354.ts`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Flat Collections Are Tested Where They Normalise and Tombstone
Id:         IMP-355
Why:        Every breeder record outside the animal/litter core — money, clients, reservations, wool, mileage, journal, judges and CRM reminders — is saved through the same `saveEntityRecord` path with its own normaliser.…
Changed:    `src/hooks/__tests__/collectionActions.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-355.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Sync Orchestration Is Tested Where It Moves a Barn Between Devices
Id:         IMP-356
Why:        LAN reconciliation, cloud app-folder sync, the verified pre-upgrade backup and the archive/restore actions are the paths a breeder trusts with the only copy of a herd.…
Changed:    `src/hooks/__tests__/syncOrchestration.test.tsx`, `vitest.config.ts`, `src/domain/improvements/entries/imp-356.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Every SQLite Collection Is Saved and Read Back, Not Just Mapped
Id:         IMP-357
Why:        The browser SQLite file is the only copy of a breeder’s herd, and the adapter writes every table through its own SQL and row mapper. A column that stops being written, a batch writer that mislabels a row or a delete that leaves the row…
Changed:    `src/storage/__tests__/webSqliteAdapterCollections.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-357.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right
Id:         IMP-358
Why:        Two silent failures sit in the store. An export can serialise before the last writes land and hand back a database with no animals, which a breeder then trusts as their backup.…
Changed:    `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`, `src/hooks/__tests__/support/memoryStorageAdapter.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-358.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Private Browsing Keeps Working Instead of Failing Every Save
Id:         IMP-359
Why:        With IndexedDB blocked — Private Browsing, Lockdown Mode, a refused permission — the app must still open the herd and accept a record for this session.…
Changed:    `src/storage/__tests__/webSqliteAdapterEphemeral.test.ts`, `vitest.config.ts`, `src/domain/improvements/entries/imp-359.ts`, `scripts/chunk-budget.json`, `docs/plans/handoff-coverage-ratchet.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Owner Checks Instead Of A Blocking Human Gate
Id:         IMP-360
Why:        The livetest of the phase pass-through showed the release tail still stopping at `release-check-p2` because the human gate is not something a runner can satisfy.…
Changed:    `prompts/preflight/uni/scripts/human-ack.mjs`, `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/preflight-state.mjs`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/run/release-plan.md`, `prompts/preflight/uni/pf-release-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `docs/HUMAN_ACK.md`, `docs/human-ack-signoffs.json`, `.github/workflows/release.yml`, `.github/workflows/ci.yml`, `package.json`, `src/domain/__tests__/humanAck.test.ts`, `src/domain/improvements/entries/imp-360.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — The Operator Documents Are Readable Inside Admin
Id:         IMP-369
Why:        The pre-release sweep existed only as a Google Doc and the agent rules only as a prompt file, so checking either meant leaving the app; the owner asked for the converted document to be reachable from Admin and to vanish with the Admin…
Changed:    `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`, `src/app/adminDocs/AGENT_EXPECTATIONS.md`, `src/components/AdminScreen.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `src/components/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — `MarkdownLite` Renders The Operator Pages Instead Of Their Source
Id:         IMP-370
Why:        Opening either documentation page from Admin showed `# Pre-Release Browser & Device Verification`, literal `**bold**`, flattened pipe tables and backticks, which is a source file rather than a page the owner can read.
Changed:    `src/components/MarkdownLite.tsx`, `src/components/__tests__/markdownLite.render.test.tsx`, `src/components/AdminScreen.tsx`, `src/components/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `scripts/chunk-budget.json`
Rejected:   A Markdown library (`marked`, `markdown-it`, ~40 KiB) and `dangerouslySetInnerHTML`: the page set uses four constructs, the bundles are budgeted, and HTML injection would need a sanitiser to be safe with text an agent later edits.
Status:     active

## 2026-11-30 — The Claim-Protocol Remainder Moves To The V4 List
Id:         IMP-371
Why:        Two checkpoints were still open in `handoff-claim-protocol` when the Alpha 3 pin reached its tag row: CP3 (a command that proves a commit is on `origin/main`) and CP4 (parent-chain, duplicate-topic, instruction invariants and the archived…
Changed:    `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`, `docs/plans/handoff-claim-protocol.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-11-30 — Agent Rule Files Are Checked, Not Trusted
Id:         IMP-372
Why:        An audit found that the six platform copies of the project rules had drifted from `AGENTS.md` — retired `PENDING:`/`HELD:` openers, no turn-end line, no logging destination — and that `prompts/master_system_prompt.md` told every platform…
Changed:    `scripts/verify-agent-config.ts`, `package.json`, `.github/workflows/ci.yml`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `src/domain/__tests__/promptsCatalog.test.ts`, `metadata.json`
Status:     active

## 2026-12-01 — The Recovery Path Is Tested, Not Just Written
Id:         IMP-373
Why:        Every breeder-facing promise in `src/storage/opfsStorage.ts` leans on a read-back path that no suite exercised: restore your own backup, open an archived herd after the folder index was lost, and salvage what is left of a database whose…
Changed:    `src/storage/__tests__/opfsStorageSalvage.test.ts`, `vitest.config.ts`, `scripts/chunk-budget.json`
Status:     active

## 2026-12-01 — One Suite Run Per Sweep, and a Sweep Table the Parity Gate Can Police
Id:         IMP-374
Why:        The owner asked for row 4 of the sweep table to be folded into the aggregate so nobody runs the test suite twice, and for a check that a CI gate cannot go missing from the sweep table again — `verify:hidden-omission` had been one.
Changed:    `scripts/verify-sweep-parity.ts`, `AGENTS.md`, `scripts/README.md`, `src/domain/improvements/claims/IMP-374.json`, `src/domain/__tests__/sweepParity.test.ts`
Status:     active

## 2026-12-01 — The Preflight Scripts Folder Keeps Its Lowercase Rule
Id:         IMP-375
Why:        `npm run preflight:lint` failed on `main` with `Uppercase name: prompts/preflight/uni/scripts/README.md`. Every file under `prompts/preflight/` must be lowercase — that tree is copied to other machines and platform prompt fetchers are…
Changed:    `prompts/preflight/uni/scripts/readme.md`, `docs/README.md`
Status:     active

## 2026-12-01 — A Release Is A Manual Dispatch, Not A Pushed Tag
Id:         IMP-376
Why:        The owner releases by opening Actions → Release PWA & Android Bundle → Run workflow and filling the form. Four documents and two preflight prompts still described a release as something that happens when a `v*.*.*` tag is pushed, and the…
Changed:    `docs/HOW_TO_CREATE_A_RELEASE.md`, `.github/WORKFLOWS_GUIDE.md`, `README.md`, `docs/WORKFLOW_DEPLOYMENT.md`, `prompts/preflight/uni/human-review-needed.md`, `prompts/preflight/uni/run/release-plan.md`, `prompts/preflight/uni/run/release-check.md`, `prompts/preflight/uni/run/read/release-check-readme.md`, `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md`, `docs/plans/handoff-v3-pin-readiness.yaml`, `src/domain/releaseCopyAudit.ts`, `src/domain/__tests__/releaseCopyAudit.test.ts`, `scripts/audit-docs.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — Sweep Hygiene Says When the Running Node Major Is Not the One .nvmrc Names
Id:         IMP-377
Why:        A local sweep reported PASS on Node 24 for a tree whose `.nvmrc` and `engines.node` both say 26, because the two files CI and the package compare are text and neither was compared with the interpreter doing the work.…
Changed:    `scripts/verify-sweep-hygiene.ts`, `scripts/README.md`
Rejected:   Failing the gate on a running-major mismatch: it would turn an AI Studio or sandbox boot on another major into a red chain with no way to pass locally, and the mismatch is advisory information rather than repo drift.
Status:     active

## 2026-12-01 — The Prune Warning, the Flush Result and the Vault-Index Self-Heal Are Checked
Id:         IMP-378
Why:        The warning that tells a breeder an old local backup rolled off without an off-device copy is stored as a JSON row in `localStorage`, and nothing tested what happens when that row is unreadable, written by an older version, or accumulated…
Changed:    `src/storage/__tests__/opfsStoragePruneWarning.test.ts`, `src/storage/__tests__/opfsStorageSalvage.test.ts`, `scripts/chunk-budget.json`
Status:     active

## 2026-12-01 — The Per-File Entries Stop Carrying Their Own Prose
Id:         IMP-379
Why:        The registry payload grows with every entry because prose is the bulk of it. Establish the seam in S1, then move the per-file entries first so the pattern — and the gate that proves the ledger did not change — is settled before the five…
Changed:    `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/imp-310.ts`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/types.ts`, `src/domain/improvementRegistry.ts`, `scripts/registry-entries.ts`, `scripts/regen-ledgers.ts`, `scripts/verify-improvements.ts`, `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/domain/__tests__/improvementRegistry.test.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — WCAG 2.2 AA Remediation — Measured Contrast, One Heading Per Route, Live Route Titles
Id:         IMP-380
Why:        The 2026-11-30 accessibility audit scored the live build 66/100 and named six blocking AA defects: a muted-text token failing 4.5:1 in both themes, 1.77:1 control borders, four routes with no h1, one static document title for every route,…
Changed:    `src/engine/primitives/themeColor.ts`, `src/domain/themePalette.ts`, `src/index.css`, `src/hooks/workspaceStore/workspaceRoutes.ts`, `src/hooks/useRouteChrome.ts`, `src/components/RouteHeading.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/components/DevelopmentScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/JudgeNotebookScreen.tsx`, `src/components/MileageTaxPanel.tsx`, `src/components/PairingComparisonMatrix.tsx`, `src/components/ModuleReferenceScreen.tsx`, `src/utils/useAccessibleDialog.ts`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `src/components/BreedingScreen.tsx`, `src/components/PedigreeScreen.tsx`, `src/components/FounderAndHeritabilityPanel.tsx`, `src/components/SpeciesMemoScreen.tsx`, `scripts/verify-a11y-targets.ts`, `scripts/verify-reflow.ts`, `scripts/verify-reflow-browser.ts`, `scripts/reflow-browser-sample.ts`, `src/domain/__tests__/reflowBrowserSample.test.ts`, `scripts/verify-sweep-parity.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-01 — An Unpushed Claim Fails the Entry Gate Instead of Costing a Renumber
Id:         IMP-381
Why:        Two entries in one session were renumbered because main claimed IMP-373 and IMP-376 first: the claim files existed only in this worktree, so no concurrent chat could see the reservation and the protocol silently protected nothing.…
Changed:    `scripts/registry-entries.ts`, `scripts/improvement-id.ts`
Rejected:   Pushing the claim automatically inside `improvements:id -- claim`: the agent shell has no repository credentials (pushes go through a separate authenticated channel), and a command that publishes on its own would put commits on main that no run reviewed.
Status:     active

## 2026-12-01 — Each Half of verify Names the Half It Did Not Run
Id:         IMP-382
Why:        Splitting `verify` into `verify:gates` and `verify:coverage` let each half finish inside a five-minute shell, but it also made a green half look like a full verification: the gates half ended on its last gate and said nothing about the…
Changed:    `AGENTS.md`, `package.json`, `scripts/README.md`, `.github/workflows/ci.yml`, `src/domain/improvements/prose/imp-382.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-01 — Landing Authority — Any Agent Commits, Pushes and Merges to `main`
Id:         IMP-383
Why:        Every rule file made a landing the owner’s move, so an agent that had already run the gates still stopped and asked for a push it was perfectly capable of doing.…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `prompts/start_new_backlog_prompt.md`, `prompts/resume_backlog_plan_prompt.md`, `scripts/verify-agent-config.ts`, `scripts/README.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/claims/IMP-383.json`, `src/domain/improvements/entries/imp-383.ts`, `src/domain/improvements/prose/imp-383.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Status:     active

## 2026-12-01 — The Registry Data Ceiling Is Derived, Not Re-Pinned
Id:         IMP-384
Why:        Recording a fix in the improvement registry kept turning `main` red. Every entry adds prose to a lazily loaded registry chunk, the chunk sat at a budget somebody had measured by hand, and the next entry pushed it over until a person raised…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-375.ts`, `scripts/README.md`, `docs/plans/handoff-merge-collisions.yaml`, `docs/plans/handoff-structural-debt.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — Tagging And Releasing Stay With The Owner
Id:         IMP-385
Why:        The owner tags and releases through personal procedures of their own, and an agent run offered to tag `v0.1.0-alpha.3` after a green gate row. The release guides already described one manual dispatch, but no rule file told an assistant…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `scripts/verify-agent-config.ts`, `src/domain/promptRegistry.ts`, `src/domain/improvements/entries/imp-385.ts`, `src/domain/improvements/prose/imp-385.ts`, `EXTRACTION_INVENTORY.md`, `PROMPT_CHANGES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Cage Prompt, the Show Vault, the Editors, the Settings Row and the Facility Board Are Checked
Id:         IMP-386
Why:        Two of the screen's silent risks are decisions rather than layout: filling a pen past its capacity and entering a show while an animal is still inside a medication withdrawal window.…
Changed:    `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, `scripts/chunk-budget.json`
Rejected:   Driving the cage path from the default board view: the quick-assign select and its confirm panel only exist in the list view, so the suite switches the housing toggle first instead of asserting on `FacilityPenBoard`. Submitting the new-location form through `fireEvent.submit` rather than a button click, because the capacity and maintenance-interval boxes are typed below/above their own min/max and the browser refuses that click before the handler runs.
Status:     active

## 2026-12-01 — The Scan Engine Is Ours, And The Preview Cannot Run Script
Id:         IMP-387
Why:        A deep audit of the site found that `createWorker("eng", 1, { logger })` passed no `workerPath`/`corePath`/`langPath`, so tesseract.js used its `cdn.jsdelivr.net` defaults: the scanner downloaded third-party JavaScript and 3 MB of English…
Changed:    `src/storage/ocrEngineAssets.ts`, `public/ocr/worker.min.js`, `public/ocr/tesseract-core-simd-lstm.wasm.js`, `public/ocr/eng.traineddata.gz`, `src/storage/pedigreeOcrScanner.ts`, `src/storage/feedTagOcr.ts`, `src/storage/__tests__/ocrEngineAssets.test.ts`, `src/components/PrintPreviewModal.tsx`, `src/components/__tests__/printPreview.render.test.tsx`, `src/components/PedigreeOcrScannerPanel.tsx`, `src/sw.ts`, `vite.config.ts`, `scripts/chunk-budget.json`, `.github/workflows/ci.yml`, `.github/workflows/preflight.yml`, `.github/workflows/release.yml`, `.github/dependabot.yml`, `README.md`, `THIRD_PARTY_NOTICES.md`
Status:     active

## 2026-12-01 — A Hand-Resolved Merge Rebuilds the Renders Before It Commits
Id:         IMP-388
Why:        Two merges in one session were resolved by hand and committed with `git commit`, which fires `post-merge` for neither, so the committed IMPROVEMENTS.md and MODULES.md were the pre-merge renders.…
Changed:    `.githooks/pre-commit`, `scripts/post-git-merge.sh`, `scripts/install-git-hooks.mjs`, `docs/AGENT_RULES_GENERATED_FILES.md`, `src/domain/__tests__/postGitMergeHook.test.ts`
Rejected:   Waiting for `npm run verify` to catch it: verify runs after the commit exists, so the red lands on main instead of the commit — which is exactly how two merges reddened main in one session.
Status:     active

## 2026-12-01 — A Merged Plan Hold Rebuilds Its Marker From the Claim
Id:         IMP-389
Why:        Two chats can be on different handoffs and both land, and the repo already regenerates its rendered ledgers after a merge for exactly that reason.…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `src/domain/improvementClaims.ts`, `src/domain/__tests__/improvementClaims.test.ts`, `scripts/improvement-id.ts`, `scripts/registry-entries.ts`, `scripts/plan-claim.ts`, `scripts/verify-plans.ts`, `scripts/post-git-merge.sh`, `AGENTS.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `GEMINI.md`, `src/domain/improvements/claims/README.md`, `src/domain/improvements/claims/IMP-389.json`, `src/domain/improvements/entries/imp-389.ts`, `src/domain/improvements/prose/imp-389.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Full Suite Uses Both Cores Instead of One
Id:         IMP-392
Why:        `npm run verify` had grown past what a five-minute shell runs comfortably — the gates half is seconds, but the coverage half alone approached the cap — and the fast half of the split could be reported as a full pass.…
Changed:    `vitest.config.ts`, `src/domain/improvements/prose/imp-392.ts`, `EXTRACTION_INVENTORY.md`
Status:     superseded by IMP-619

## 2026-12-01 — Settings Gets A Store-Facade Builder Like The Other Three Screens
Id:         IMP-393
Why:        Every other screen had its props built by one named builder, so the shell no longer knew which store key fed which prop — Settings was the exception, and it was the largest hand-wired block left.…
Changed:    `src/components/settingsScreenStoreProps.ts`, `src/components/__tests__/settingsScreenStoreProps.test.tsx`, `src/components/README.md`, `src/App.tsx`, `src/domain/improvementRegistry.ts`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `docs/plans/handoff-store-facade-adoption.yaml`, `src/domain/improvements/claims/IMP-393.json`, `src/domain/improvements/entries/imp-393.ts`, `src/domain/improvements/prose/imp-393.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Brand Faces Ship With The App, Not With A CDN
Id:         IMP-394
Why:        `index.html` fetched Fraunces, Plus Jakarta Sans and JetBrains Mono from `fonts.googleapis.com` behind the usual `media="print"` / `onload="this.media='all'"` trick.…
Changed:    `public/fonts/fraunces-latin.woff2`, `public/fonts/plus-jakarta-sans-latin.woff2`, `public/fonts/jetbrains-mono-latin.woff2`, `public/fonts/OFL.txt`, `src/index.css`, `index.html`, `src/sw.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-04.ts`, `src/domain/improvements/rationales.ts`, `src/storage/__tests__/postImportHardening.test.ts`, `THIRD_PARTY_NOTICES.md`, `scripts/chunk-budget.json`, `prompts/preflight/uni/run/audit.md`, `.github/workflows/ci-reusable.yml`
Status:     active

## 2026-12-01 — The Ledger Prose Is Data, Not The Largest Code Chunk
Id:         IMP-395
Why:        Two landings in a row left `main` red on the chunk budget because both sides had written their own `largestChunkKiB`, and the number that moved was always ledger prose.…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-budget.json`, `src/domain/improvements/entries/imp-384.ts`, `src/domain/improvements/entries/imp-390.ts`
Status:     active

## 2026-12-01 — Export And Import Labels Name What They Act On
Id:         IMP-396
Why:        A click-through found five export buttons labelled only by file extension, an uploaded spreadsheet titled "ZIP #1" under a HerdBoss heading, a merge dialog that showed counts without saying whether the existing animal survives, and a…
Changed:    `src/components/ImportExportHubScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/domain/syncAndExports.ts`, `src/domain/__tests__/exportersRegistry.test.ts`
Status:     active

## 2026-12-01 — Every Restore Path Refuses A Newer File, From One Guard
Id:         IMP-397
Why:        The alpha.3 hardening pass added forward-schema refusals to JSON restore, SQLite import and vault envelopes, and a fresh review asked what a file from a newer build does everywhere else.…
Changed:    `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/backupVault.ts`, `src/domain/backupArchive.ts`, `src/domain/archiveInspector.ts`, `src/storage/archiveAndImport.worker.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/storageAdapter.ts`, `src/storage/webSqliteAdapter.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/workspaceStore/startupSchemaNotice.ts`, `src/hooks/workspaceStore/storeNoticeActions.ts`, `src/hooks/useWorkspaceStore.ts`, `src/engine/primitives/crypto.ts`, `src/domain/improvements/entries/imp-397.ts`, `src/domain/improvements/prose/imp-397.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `src/domain/__tests__/backupVault.test.ts`, `src/domain/__tests__/syncAndExports.test.ts`, `src/domain/__tests__/archiveInspector.test.ts`, `src/domain/__tests__/schemaStampGuard.test.ts`, `src/hooks/__tests__/newerSchemaNotice.test.ts`, `src/hooks/__tests__/newerSchemaNoticeStore.test.ts`, `src/hooks/__tests__/startupSchemaNotice.test.ts`, `src/hooks/__tests__/storeNoticeActions.test.ts`, `src/hooks/__tests__/support/newerSchemaDatabase.ts`, `src/engine/__tests__/storageAndCrypto.test.ts`
Status:     active

## 2026-12-01 — A Hidden Build May Shorten A Cycle, Never Invent One
Id:         IMP-398
Why:        The owner asked for the Module Hider to be stress-tested against real builds. Three flips — an admin cascade, all fifteen content modules, and a route-less framework module — showed `verify:chunks` failing on hidden builds for two reasons…
Changed:    `scripts/verify-chunk-graph.ts`, `scripts/chunk-cycle-rules.ts`, `scripts/verify-hidden-builds.ts`, `src/app/__tests__/chunkCycleRules.test.ts`, `package.json`, `scripts/README.md`, `src/domain/improvements/entries/imp-398.ts`, `src/domain/improvements/prose/imp-398.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — Handoff Sync — Check `main` At The Start And Land Each Block
Id:         IMP-399
Why:        Agents run concurrently in this repo, and the owner watched the same work being solved twice because an agent held a handoff measured against a main that had already moved, or kept a finished block unlanded until the end of the run.…
Changed:    `scripts/handoff-sync.ts`, `scripts/plan-claim.ts`, `src/domain/planClaims.ts`, `src/domain/improvements/entries/imp-399.ts`, `src/domain/improvements/claims/IMP-399.json`, `package.json`, `scripts/README.md`, `scripts/post-git-merge.sh`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `prompts/master_system_prompt.md`, `scripts/verify-agent-config.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — The Built Page Carries A Hashed CSP, And A Report Has Somewhere To Land
Id:         IMP-400
Why:        The audit left four Highs that were all repository settings plus one that looked like code: no CSP on the shipped origin. It had been recorded as blocked on the inline boot guard, but that guard is only a problem for a hand-written policy…
Changed:    `scripts/vite-plugin-csp.ts`, `vite.config.ts`, `SECURITY.md`, `docs/THREAT_MODEL.md`
Status:     active

## 2026-12-01 — An Imported Animal Has To Name Itself
Id:         IMP-401
Why:        A third-party or hand-edited JSON file should not be able to inflate the herd with rows nobody can identify. The audit reached this by merging a two-field record and watching it appear as "Unnamed";…
Changed:    `src/domain/importedAnimalCompleteness.ts`, `src/hooks/workspaceStore/backupImportController.ts`, `src/domain/__tests__/importedAnimalCompleteness.test.ts`
Status:     active

## 2026-12-01 — An Open Plan Is the Next Request, Not "Nothing"
Id:         IMP-402
Why:        A run ended with `Need from you: nothing.` after landing a slice of this chat's own open plan — accurate about decisions, wrong about the next turn: the owner had to ask why nothing was needed when the plan clearly continued.…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/claims/IMP-402.json`, `src/domain/improvements/entries/imp-402.ts`, `src/domain/improvements/prose/imp-402.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`
Rejected:   Silencing the handoff line entirely while a plan is open: that loses the one place a stale hold, a missing secret or a device test is reported, which is what the line exists for.
Status:     active

## 2026-12-01 — A Merge Checks Main Before It Lands
Id:         IMP-403
Why:        `main` in this project moves every few minutes, and parallel chats kept landing commits that were red on arrival: a claim token naming a different claim's token, an entry saved under the previous id, a new prompt with stale count pins, a…
Changed:    `scripts/pre-merge-check.ts`, `scripts/handoff-sync.ts`, `scripts/README.md`, `package.json`, `EXTRACTION_INVENTORY.md`, `src/domain/README.md`
Status:     active

## 2026-12-01 — The Owner Queue Has One Page, and a Gate That Keeps It Honest
Id:         IMP-404
Why:        After the site, preflight, test and handoff review, the owner asked for all of the person-only items to be gathered in one place that is easy to work from, reachable from the Admin page, with checkboxes to mark what is already done, and…
Changed:    `src/domain/humanAttentionRegister.ts`, `src/components/HumanAttentionRegisterPage.tsx`, `src/components/AdminScreen.tsx`, `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx`, `src/components/__tests__/adminScreen.render.test.tsx`, `scripts/verify-human-register.ts`, `prompts/preflight/uni/scripts/human-ack.mjs`, `prompts/preflight/uni/scripts/human-ack.d.mts`, `package.json`, `.github/workflows/ci.yml`, `src/components/README.md`, `src/domain/README.md`
Rejected:   A fourth lazy route for the page: it would need a new module id, an `App.tsx` edit with a boot-SHA re-pin, one more chunk and a chunk-budget re-pin, all for an owner-only surface that is hidden with `admin` anyway. It is rendered in place, with its own "Back to Admin", and the tick state stays a local convenience rather than a record.
Status:     active

## 2026-12-01 — Browser Identity, Install Path and the Per-Platform Option Matrix
Id:         IMP-406
Why:        The device tiers told a user exactly how much their hardware could hold, but browser advice stopped at "older browser version" and an iOS-only install dialog.…
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/domain/deviceCapability.ts`, `src/storage/deviceCapabilityDetector.ts`, `src/components/DeviceCapabilityCard.tsx`, `src/engine/__tests__/deviceCapabilityProfile.test.ts`, `EXTRACTION_INVENTORY.md`, `src/engine/README.md`
Status:     active

## 2026-12-01 — Loading The Three Binding Rules Is A Step, Not A Hope
Id:         IMP-407
Why:        A full session followed `AGENTS.md` — its §6 edit discipline, its ledger protocol, its boot-lock checksums, its rendered-file rules, its landing authority — for hundreds of tool calls, renumbered a colliding ledger id three times, landed…
Changed:    `scripts/agent-rules.ts`, `scripts/verify-agent-config.ts`, `package.json`, `AGENTS.md`, `GEMINI.md`
Status:     active

## 2026-12-01 — A Reload Returns To The Screen You Left
Id:         IMP-408
Why:        A refresh, a phone screen-off, or an OS memory reclaim should not cost the user their place. The audit found the address bar always rewrote to `/`, so a copied URL always pointed at Home and a reload always dropped the workflow;…
Changed:    `src/hooks/useLastRouteMemory.ts`, `src/components/RouteHeading.tsx`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/__tests__/useLastRouteMemory.test.ts`
Status:     active

## 2026-12-01 — The Sweep Asks Whether The Answers Changed, Not Just Whether The Code Is Tidy
Id:         IMP-409
Why:        The owner asked which general topic the preflight collection was missing. The evaluation found the collection thorough on structure, hygiene, security and publishing, and empty on behaviour: nothing verified that the app still computes the…
Changed:    `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/run/regression-check.md`, `prompts/preflight/uni/run/read/regression-check-readme.md`, `prompts/preflight/uni/pf-launcher-uni.md`, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, `prompts/preflight/uni/templates/pf-launcher-uni-clean.md`, `src/domain/__tests__/promptsCatalog.test.ts`, `src/domain/promptsCatalog.ts`, `src/domain/improvements/claims/IMP-409.json`, `src/domain/improvements/entries/imp-409.ts`, `src/domain/improvements/prose/imp-409.ts`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — One Module Per Route, Outside The Boot-Locked Shell
Id:         IMP-410
Why:        Every new screen meant editing the shell that boots the app, which is the one file the repository asks agents not to change casually, and each of those edits needed a hash re-pin and a full gate run.…
Changed:    `src/App.tsx`, `src/components/routes/index.tsx`, `src/components/routes/types.ts`, `src/components/ShellModals.tsx`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/components/__tests__/moduleGating.render.test.tsx`
Status:     active

## 2026-12-01 — A Pedigree Link Table Is Not A Second Herd
Id:         IMP-411
Why:        A user who exports their herd and imports it back expects the herd to survive the trip. Landing in a workspace where every animal’s sex is gone and 42 parent warnings are waiting is worse than a plain error, because the data looks imported…
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/__tests__/exportersRegistry.test.ts`
Status:     active

## 2026-12-01 — A Busy Plan Without A Claim Is Reported As Worked
Id:         IMP-412
Why:        The owner manual-verified that a handoff was in use by another agent while the claim report listed it as unclaimed, and asked for the reporting of claimed handoffs to be fixed rather than the plan taken.
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `scripts/plan-activity.ts`, `scripts/verify-plans.ts`, `scripts/plan-claim.ts`, `docs/plans/claims/README.md`
Status:     active

## 2026-12-01 — The HMR Client Stops Dialling A Socket It Was Never Given
Id:         IMP-414
Why:        A console that cries wolf on every reload trains people to ignore it, and this preview deliberately runs without live reload so the iframes do not flicker.…
Changed:    `vite.config.ts`
Status:     active

## 2026-12-01 — A Rule File Must Be One Document Before A Gate May Call It Green
Id:         IMP-415
Why:        The owner asked what had allowed a session to work for hundreds of tool calls without opening `prompts/master_system_prompt.md`, and then pointed out that the gate built in response never touched three of the reasons given: nothing marked…
Changed:    `scripts/verify-agent-config.ts`, `scripts/agent-rules.ts`, `prompts/README.md`, `.clinerules`, `.cursor/rules/project.mdc`, `.roorules`, `.windsurfrules`, `CLAUDE.md`, `.github/copilot-instructions.md`
Rejected:   Deleting the four superseded `master_system_prompt_old_*` copies so the folder has one candidate: removal of prompt history is the owner’s call, and an index answers the ambiguity without losing the record. Moving the marker check into a new standalone gate was rejected too — it belongs in the gate that already reads every rule file.
Status:     active

## 2026-12-01 — Hold The OCR Parser Out Of This Release
Id:         IMP-416
Why:        The owner said the OCR module is not ready for the upcoming version and asked for it to be put on the hide list rather than left visible.
Changed:    `src/app/moduleHiderIds.ts`, `src/domain/improvements/entries/imp-416.ts`, `src/domain/improvements/prose/imp-416.ts`, `src/domain/improvements/claims/IMP-416.json`, `src/components/ImportExportHubScreen.tsx`, `scripts/vite-plugin-omit-hidden-payloads.ts`, `scripts/verify-hidden-omission.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-01 — A Twelve-URL Crawl Surface: Prerendered Path Routes, Real 404s and an Indexability Gate
Id:         IMP-417
Why:        The crawl audit scored the site 74/100 and named the two remaining blocks: one indexable URL for eleven screens, and verification evidence only the owner can supply.…
Changed:    `index.html`, `src/App.tsx`, `src/domain/routePaths.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/sw.ts`, `src/components/PromptsDirectoryScreen.tsx`, `scripts/prerender.ts`, `scripts/siteIdentity.ts`, `scripts/verify-site-identity.ts`, `scripts/verify-indexability.ts`, `scripts/indexnow.mjs`, `vite.config.ts`, `public/sitemap.xml`, `public/robots.txt`, `.github/workflows/ci.yml`, `AGENTS.md`, `scripts/verify-sweep-parity.ts`, `scripts/chunk-budget.json`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/entries/imp-348.ts`
Status:     active

## 2026-12-01 — The Reflow Sweep Measures the Screens It Names
Id:         IMP-418
Why:        The owner could not tell whether this gate worked: CI was green but nothing local had ever seen it green, because this sandbox has no root and Chromium will not start without its system libraries, so every run printed `BLOCKED` and exited…
Changed:    `scripts/verify-reflow-browser.ts`, `scripts/verify-reflow.ts`, `scripts/README.md`
Status:     active

## 2026-12-01 — A Cancelled Folder Picker Says So Instead Of Looking Untouched
Id:         IMP-419
Why:        A button that does nothing when you dismiss its dialog is indistinguishable from a button that is broken, and the fix must not cry error at someone who simply changed their mind.…
Changed:    `src/components/hub/HubSyncPanel.tsx`, `src/components/hub/useHubImportActions.ts`
Status:     active

## 2026-12-01 — A Current iPhone Is Not An Old Browser
Id:         IMP-420
Why:        The owner photographed the production build on an iPhone 15 in Safari and asked for the browser to be fixed: only the alert box was wrong, because the capability card already identified the browser and called it the best available option.
Changed:    `src/engine/primitives/deviceCapabilityProfile.ts`, `src/domain/__tests__/deviceCapability.test.ts`
Status:     active

## 2026-12-01 — A Waived Owner Row Is Carried, Not Deleted
Id:         IMP-421
Why:        The owner said plainly that the personal to-do rows will not be done for this version, did not want them deleted because later versions still owe them, and asked for them to be marked done-for-this-version or bypassed so the release can…
Changed:    `src/domain/humanAttentionRegister.ts`, `src/components/HumanAttentionRegisterPage.tsx`, `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx`, `scripts/verify-human-register.ts`, `src/domain/milestones.ts`, `src/domain/__tests__/milestones.test.ts`
Status:     active

## 2026-12-02 — The Crash Screen Says Why The Workspace Copy Is Missing
Id:         IMP-422
Why:        The crash screen exists to rescue the user’s data, and it was silently shipping an empty support bundle when its own rescue read failed: support could not tell an empty workspace from a broken read, and the user had nothing to report…
Changed:    `src/components/CrashErrorBoundary.tsx`, `src/storage/storageProtection.ts`, `src/domain/supportBundle.ts`, `src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx`, `src/domain/improvements/claims/IMP-422.json`, `src/domain/improvements/entries/imp-422.ts`, `src/domain/improvements/prose/imp-422.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Every Way the Export Canary Fails Now Says Why
Id:         IMP-423
Why:        The owner asked for the coverage ratchet to keep moving while a broader token was being minted, and the plan named this file's canary paths as its next slice.
Changed:    `src/storage/__tests__/opfsExportCanary.test.ts`
Status:     active

## 2026-12-02 — The Rules Keep Their Meaning And Lose Their Wall
Id:         IMP-424
Why:        The owner said assistants had started hesitating at the reading list because the master prompt and its associated files had grown long, and asked how to optimise and improve those files — plus the very long page files such as index.html —…
Changed:    `docs/agent/HANDOFF_PROTOCOL.md`, `AGENTS.md`, `GEMINI.md`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/README.md`
Status:     active

## 2026-12-02 — The Boot Guard And First-Paint CSS Leave The Boot-Locked Page
Id:         IMP-425
Why:        After the rules files were slimmed down, the owner named index.html as the next long file to improve and said to proceed as I saw fit.
Changed:    `index.html`, `public/boot/guard.js`, `public/boot/first-paint.css`, `scripts/chunk-budget.json`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/claims/IMP-425.json`, `src/domain/improvements/entries/imp-425.ts`, `src/domain/improvements/prose/imp-425.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Largest Registry Part Starts Giving Its Entries Their Own Files
Id:         IMP-426
Why:        The owner asked which long files still needed work, then asked for those targets to be put into a handoff so they can be worked one by one, and for me to start on one.
Changed:    `docs/plans/handoff-file-size.yaml`, `scripts/audit-layers.ts`, `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-069.ts`, `src/domain/improvements/entries/imp-078.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/claims/IMP-426.json`, `src/domain/improvements/entries/imp-426.ts`, `src/domain/improvements/prose/imp-426.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Zero Circular Chunks: Ownership Fixed At The Import, Allowlist Emptied
Id:         IMP-427
Why:        The owner queued the structural-debt handoff for after the v3 tag; this run picked it up and worked its first block.
Changed:    `vite.config.ts`, `src/storage/offThreadWorkerClient.ts`, `src/storage/capturedIdeasStore.ts`, `src/domain/importers/conflictResolver.ts`, `scripts/chunk-cycle-allowlist.json`, `scripts/chunk-budget.json`, `src/storage/__tests__/postImportHardening.test.ts`, `src/domain/improvements/claims/IMP-427.json`, `src/domain/improvements/entries/imp-427.ts`, `src/domain/improvements/prose/imp-427.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — One Claim Rule Every Platform Reads, And A Gate That Compares Wording
Id:         IMP-428
Why:        The owner asked for the audit to be more than a report: push the prompt revision, fix the three HIGH findings properly rather than restating them, and land it all on main.
Changed:    `AGENTS.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.cursor/rules/engine-and-features.mdc`, `.cursor/rules/android-wrapper.mdc`, `.github/instructions/engine-and-features.instructions.md`, `.github/instructions/android-wrapper.instructions.md`, `scripts/verify-agent-config.ts`, `prompts/master_system_prompt.md`, `src/domain/improvements/claims/IMP-428.json`, `src/domain/improvements/entries/imp-428.ts`, `src/domain/improvements/prose/imp-428.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Species Hub Takes The Store Facades, Not Forty-Six Props
Id:         IMP-429
Why:        The builders stopped the shell from knowing which store key fed which prop, but the screen still received forty-six callbacks it could not distinguish from the shell's own, and every new panel prop had to be threaded through the builder…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/routes/dashboard.tsx`, `src/components/__tests__/support/dashboardStoreStub.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/components/__tests__/speciesDashboardHub.render.test.tsx`, `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/README.md`, `docs/plans/handoff-store-facade-adoption.yaml`, `src/domain/improvements/claims/IMP-429.json`, `src/domain/improvements/entries/imp-429.ts`, `src/domain/improvements/prose/imp-429.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Import/Export Hub Gets Its Store Builder Too
Id:         IMP-430
Why:        Finish the structural-debt handoff completely: the chunk-cycle ratchet was already emptied, and the remaining row was the facade adoption, whose dashboard half landed concurrently as IMP-429.
Changed:    `src/components/importExportHubStoreProps.ts`, `src/components/routes/importExport.tsx`, `src/components/README.md`, `MODULES.md`, `src/domain/humanAttentionRegister.ts`, `docs/plans/handoff-structural-debt.yaml`, `src/domain/improvements/claims/IMP-430.json`, `src/domain/improvements/entries/imp-430.ts`, `src/domain/improvements/prose/imp-430.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Seventy-Six More Fixes Leave the Largest Registry Part
Id:         IMP-431
Why:        The owner asked for the remaining long files to be worked through from a handoff, starting wherever I chose; this is the second slice of the first row.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-079.ts`, `src/domain/improvements/entries/imp-155.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/claims/IMP-431.json`, `src/domain/improvements/entries/imp-431.ts`, `src/domain/improvements/prose/imp-431.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Another Seventy-Seven Fixes Leave the Largest Registry Part
Id:         IMP-432
Why:        The owner asked for the remaining long files to be worked through from a handoff; this is the third slice of its first row.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvements/entries/imp-156.ts`, `src/domain/improvements/entries/imp-232.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/claims/IMP-432.json`, `src/domain/improvements/entries/imp-432.ts`, `src/domain/improvements/prose/imp-432.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Last Registry Part Is Deleted, Not Just Shrunk
Id:         IMP-433
Why:        The owner asked for the remaining long files to be worked through from a handoff; this closes its first row by deleting the largest file in the repository.
Changed:    `src/domain/improvements/registry-part-05.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-233.ts`, `src/domain/improvements/entries/imp-309.ts`, `src/domain/improvements/entries/imp-379.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/entries/README.md`, `src/domain/improvements/prose/index.ts`, `src/domain/improvements/prose/README.md`, `src/domain/improvements/README.md`, `src/domain/improvements/claims/IMP-433.json`, `src/domain/improvements/entries/imp-433.ts`, `src/domain/improvements/prose/imp-433.ts`, `docs/plans/handoff-file-size.yaml`, `AGENTS.md`, `GEMINI.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Crash Logger Says When Its Own Storage Fails
Id:         IMP-434
Why:        A support bundle is only as honest as the logger behind it: when the logger cannot persist, prune or clear, the history it hands over is incomplete and nothing said which part was missing.…
Changed:    `src/storage/crashLogger.ts`, `src/storage/__tests__/crashLoggerSelfReporting.test.ts`, `src/domain/improvements/claims/IMP-434.json`, `src/domain/improvements/entries/imp-434.ts`, `src/domain/improvements/prose/imp-434.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Species Dashboard Sheds Three Sections
Id:         IMP-435
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `src/components/speciesDashboard/SpeciesAttentionAlerts.tsx`, `src/components/speciesDashboard/CertificateLightbox.tsx`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-435.json`, `src/domain/improvements/entries/imp-435.ts`, `src/domain/improvements/prose/imp-435.ts`
Status:     active

## 2026-12-02 — The Herd Screen Sheds Its Care Journal and Print Pieces
Id:         IMP-436
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/HerdScreen.tsx`, `src/components/herd/HerdCareJournal.tsx`, `src/components/herd/HerdBatchPrintPreview.tsx`, `src/components/herd/WeightTrendSvg.tsx`, `src/components/herd/HerdLegLightbox.tsx`, `src/components/herd/HerdModalSuspenseBoundary.tsx`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/entries/imp-283.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-436.json`, `src/domain/improvements/entries/imp-436.ts`, `src/domain/improvements/prose/imp-436.ts`
Status:     active

## 2026-12-02 — Three Three-Thousand-Line Screens Each Lose a Section
Id:         IMP-437
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/components/development/MaintenanceWorkspace.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/EconomicsLedgerScreen.tsx`, `src/components/development/DestructiveResetLab.tsx`, `src/components/importExport/ExportersSection.tsx`, `src/components/economics/ledgerDrafts.ts`, `src/domain/improvements/entries/imp-396.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-437.json`, `src/domain/improvements/entries/imp-437.ts`, `src/domain/improvements/prose/imp-437.ts`
Status:     active

## 2026-12-02 — The Domain Trio Splits Off Its Clients, Reports and Cage Cards
Id:         IMP-438
Why:        The owner asked for the remaining long files to be worked through from the handoff plan; this is one of its protected-module rows, done on that explicit request.
Changed:    `src/domain/models.ts`, `src/domain/reportGenerators.ts`, `src/domain/syncAndExports.ts`, `src/domain/models/clientRecords.ts`, `src/domain/reportGenerators/reportTypes.ts`, `src/domain/reportGenerators/exportFormats.ts`, `src/domain/syncAndExports/thermalCageCard.ts`, `src/domain/improvements/registry-part-02.ts`, `src/domain/improvements/registry-part-03.ts`, `src/domain/improvements/rationales.ts`, `docs/plans/handoff-file-size.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`, `src/domain/improvements/claims/IMP-438.json`, `src/domain/improvements/entries/imp-438.ts`, `src/domain/improvements/prose/imp-438.ts`
Status:     active

## 2026-12-02 — The Coverage Gate Gets Its First Measured Verdict
Id:         IMP-439
Why:        The owner asked for the coverage gate to be measured on the landed tree instead of left as a silent gap, with any genuine shortfall fixed as narrowly as possible.
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-439.json`, `src/domain/improvements/entries/imp-439.ts`, `src/domain/improvements/prose/imp-439.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Phone Stops Zooming, Sinking And Reloading Itself
Id:         IMP-440
Why:        After the owner confirmed the bottom-bar label fix on both his phone and the built-in browser, he asked what else the mobile handling was getting wrong, then told me to patch every finding in one pass, self-solve what I could, and then…
Changed:    `index.html`, `src/App.tsx`, `src/index.css`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-440.ts`, `src/domain/improvements/prose/imp-440.ts`, `src/domain/improvements/claims/IMP-440.json`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Species Hub Calls The Store At The Use Site, Not Through A Flat Action List
Id:         IMP-441
Why:        The facade door was the payoff, but a screen that must still ask a seam for a renamed store method has not stopped carrying a flat action list; it moved it one file over.…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboardStoreProps.ts`, `src/components/__tests__/speciesDashboardStoreProps.test.tsx`, `src/domain/improvements/claims/IMP-441.json`, `src/domain/improvements/entries/imp-441.ts`, `src/domain/improvements/prose/imp-441.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Preflight Coverage Fails When A Track, Report Or Gate Loses Its Owner
Id:         IMP-442
Why:        The owner asked for the whole preflight prompt collection, answered six scoping questions, and needed the steps, gates and reports to hold together while they were away from the keyboard.
Changed:    `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/manifest/manifest.schema.json`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `prompts/preflight/uni/run/release-recovery.md`, `prompts/preflight/uni/run/platform-check.md`, `prompts/preflight/uni/run/data-lifecycle.md`, `prompts/preflight/uni/run/read/release-recovery-readme.md`, `prompts/preflight/uni/run/read/platform-check-readme.md`, `prompts/preflight/uni/run/read/data-lifecycle-readme.md`, `prompts/preflight/uni/reports/a11y-baseline.md`, `prompts/preflight/uni/reports/a11y-check.md`, `prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/promptRegistry.ts`, `src/domain/improvements/entries/imp-441.ts`, `src/domain/improvements/prose/imp-441.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-442.json`, `PROMPT_CHANGES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Shared File Says Whether It Arrived
Id:         IMP-443
Why:        Sharing five photos into the app and seeing none is indistinguishable from a broken app when nothing anywhere says what happened. The worker is the only code that sees the share body, so the record had to be produced there — and it had to…
Changed:    `src/sw.ts`, `src/domain/shareTargetIntake.ts`, `src/domain/__tests__/shareTargetIntake.test.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `src/domain/improvements/claims/IMP-443.json`, `src/domain/improvements/entries/imp-443.ts`, `src/domain/improvements/prose/imp-443.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Drive and OneDrive Transports and the PKCE Hand-Off Are Checked
Id:         IMP-444
Why:        Cloud backup is the one feature where a silent bug costs the owner the herd, and the two halves that touch the network had no test: the four existing cases ran the orchestrator through injected transports, so a wrong Drive URL, a multipart…
Changed:    `src/storage/__tests__/cloudAppFolderSync.test.ts`, `src/storage/cloudAppFolderSync.ts`, `vitest.config.ts`, `src/domain/improvements/claims/IMP-444.json`, `src/domain/improvements/entries/imp-444.ts`, `src/domain/improvements/prose/imp-444.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Stub A Hidden Module’s Panel Out Of The Build
Id:         IMP-445
Why:        After the payload channel landed, the owner asked for the hiding module to be finished properly — that everything the hidden module owns leaves the build, not just its files.
Changed:    `src/app/moduleHiderIds.ts`, `scripts/hidden-omission-plan.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-hidden-builds.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `src/app/adminModuleReference.ts`, `src/domain/improvements/entries/imp-445.ts`, `src/domain/improvements/prose/imp-445.ts`, `src/domain/improvements/claims/IMP-445.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Landscape, Tap Delay, Keyboards And The Launch Flash
Id:         IMP-446
Why:        After the mobile ergonomics pass landed, the owner asked for every follow-up it reported to be finished in one go — one commit, one deploy, proven on the deployed build rather than in the source — including the launch plates, with the…
Changed:    `index.html`, `src/App.tsx`, `src/index.css`, `src/hooks/useKeyboardInset.ts`, `src/hooks/__tests__/useKeyboardInset.test.ts`, `src/components/CalendarIntegrationModals.tsx`, `src/components/FeedLedgerScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `vite.config.ts`, `public/splash/320x568-2x.png`, `public/splash/375x667-2x.png`, `public/splash/375x812-3x.png`, `public/splash/390x844-3x.png`, `public/splash/393x852-3x.png`, `public/splash/414x896-2x.png`, `public/splash/414x896-3x.png`, `public/splash/428x926-3x.png`, `public/splash/430x932-3x.png`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-446.ts`, `src/domain/improvements/prose/imp-446.ts`, `src/domain/improvements/claims/IMP-446.json`, `CHANGELOG.md`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Rule Files That Can Be Followed Literally, And Text That Is Data
Id:         IMP-447
Why:        The owner asked for a deep re-evaluation: score the repository, read the audit prompt that scans it, find what that prompt itself missed, improve the prompt, repair what the findings named, then re-run and compare — all self-solved against…
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `prompts/master_system_prompt.md`, `docs/agent/AGENT_READING_MAP.md`, `scripts/verify-agent-config.ts`, `src/domain/improvements/claims/IMP-447.json`, `src/domain/improvements/entries/imp-447.ts`, `src/domain/improvements/prose/imp-447.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Reflow Sweep Finishes All 24 Measurements, And Its Font Crash Is Named
Id:         IMP-448
Why:        The owner asked for the campaign’s last red gate to be repaired as a robustness problem first, and for the reports to record what was actually observed rather than defaulting to `UNVERIFIED`.
Changed:    `scripts/verify-reflow-browser.ts`, `scripts/README.md`, `scripts/chunk-budget.json`, `src/components/HomeSpeciesScreen.tsx`, `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/a11y-check.md`, `prompts/preflight/uni/reports/a11y-baseline.md`, `prompts/preflight/uni/reports/_triage.md`, `src/domain/improvements/entries/imp-448.ts`, `src/domain/improvements/prose/imp-448.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-448.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Herd Registry Takes One Store Door
Id:         IMP-449
Why:        The owner left a handoff naming the herd registry as the last screen whose seam handed the screen flat attributes, and asked for that move to be completed with no behaviour change and the same gates.
Changed:    `src/components/herdScreenStoreProps.ts`, `src/components/HerdScreen.tsx`, `src/components/routes/herd.tsx`, `src/components/__tests__/support/herdStoreStub.ts`, `src/components/__tests__/herdRegistry.render.test.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/README.md`, `src/domain/improvements/claims/IMP-449.json`, `src/domain/improvements/entries/imp-449.ts`, `src/domain/improvements/prose/imp-449.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Improvement Log Reads By Topic And Renders By Decision
Id:         IMP-450
Why:        The owner asked whether the improvement log could be merged and collapsed, and whether the topics could be widened so agents have more chance to contribute into existing entries.…
Changed:    `src/domain/improvements/types.ts`, `src/domain/improvements/topics.ts`, `src/domain/improvements/granularity.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/granularity.test.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `src/domain/improvements/README.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `EXTRACTION_INVENTORY.md`, `vite.config.ts`, `src/domain/improvements/claims/IMP-450.json`, `src/domain/improvements/entries/imp-450.ts`, `src/domain/improvements/prose/imp-450.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — The Idea Store Keeps Its IndexedDB Copy, OPFS Mirror And Native Bridge
Id:         IMP-451
Why:        Captured ideas are the one store where the user has typed something and not yet filed it, so losing them is invisible: nothing downstream re-derives them.…
Changed:    `src/storage/__tests__/capturedIdeasStore.test.ts`, `src/storage/capturedIdeasStore.ts`, `vitest.config.ts`, `src/domain/improvements/claims/IMP-451.json`, `src/domain/improvements/entries/imp-451.ts`, `src/domain/improvements/prose/imp-451.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Failed Save Says Why
Id:         IMP-452
Why:        A save that fails on a full phone must tell the user what to do — open Recovery & Backups, switch photos to Compact, free space — and leave a record support can read.…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/persistenceFailureReporting.test.tsx`, `src/storage/cloudAppFolderSync.ts`, `src/storage/__tests__/cloudAppFolderSync.test.ts`, `src/domain/improvements/claims/IMP-452.json`, `src/domain/improvements/entries/imp-452.ts`, `src/domain/improvements/prose/imp-452.ts`, `docs/plans/handoff-error-logging.yaml`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Binder Is Built One Page At A Time
Id:         IMP-453
Why:        The spaghetti audit measured functions, not files, and this was the largest single function in the app: every page kind edited the same 1,176 lines, so a change to the show table risked the cover certificate and no reviewer could see one…
Changed:    `src/domain/binder.ts`, `src/domain/binderSections.ts`, `src/domain/improvements/claims/IMP-453.json`, `src/domain/improvements/entries/imp-453.ts`, `src/domain/improvements/prose/imp-453.ts`, `docs/plans/handoff-component-decomposition.yaml`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Brand-New Workspace Starts Empty, And Says So
Id:         IMP-454
Why:        The owner decided on 2026-12-01 that the eleven-species sample workspace is a testing convenience, not the intended new-user experience: a new user should choose between that sample herd and their own setup.…
Changed:    `src/domain/onboarding.ts`, `src/domain/models.ts`, `src/domain/syncAndExports.ts`, `src/domain/inputSanitization.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/sqliteRowMappers.ts`, `src/storage/sqliteRowWriters.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/domain/__tests__/onboarding.test.ts`, `src/storage/__tests__/webSqliteAdapterEphemeral.test.ts`, `src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts`, `src/storage/__tests__/webSqliteAdapterRecovery.test.ts`, `src/storage/__tests__/crossTabLockAndReload.test.ts`, `src/storage/__tests__/nativeBackingStore.test.ts`, `src/storage/__tests__/restrictedBrowserAndBfcache.test.ts`, `src/domain/improvements/claims/IMP-454.json`, `src/domain/improvements/entries/imp-080.ts`, `src/domain/improvements/entries/imp-350.ts`, `src/domain/improvements/entries/imp-359.ts`, `src/domain/improvements/entries/imp-454.ts`, `src/domain/improvements/prose/imp-454.ts`, `docs/plans/handoff-new-user-onboarding.yaml`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — Skipping Coverage Needs an Observed Timeout, Not a Guess
Id:         IMP-455
Why:        The owner asked for the five-minute premise to be replaced with the measured whole-suite timings, and for the rules to say when skipping coverage is actually justified, without loosening the gate.
Changed:    `AGENTS.md`, `src/domain/improvements/claims/IMP-455.json`, `src/domain/improvements/entries/imp-455.ts`, `src/domain/improvements/prose/imp-455.ts`, `src/domain/binder.ts`, `src/domain/binderSections.ts`, `src/domain/improvements/rationales.ts`, `EXTRACTION_INVENTORY.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Dead Exports Removed Across App, Domain, Engine And Storage
Id:         IMP-456
Why:        Keep the public surface honest: an export nothing calls reads as supported API, and the next agent may build on it instead of deleting it.
Changed:    `src/app/pedigreeAppWiring.ts`, `src/domain/importedAnimalCompleteness.ts`, `src/domain/routePaths.ts`, `src/engine/primitives/genericSync.ts`, `src/engine/primitives/sanitization.ts`, `src/hooks/__tests__/slicePorts.test.ts`, `src/storage/localSyncChannels.ts`, `src/storage/storageProtection.ts`, `src/domain/improvements/entries/imp-455.ts`, `src/domain/improvements/prose/imp-455.ts`, `src/domain/improvements/claims/IMP-456.json`
Status:     active

## 2026-12-02 — Cloud App-Folder Reaches The Screens Through Its Port
Id:         IMP-457
Why:        Keep the app layer owning the browser-storage edge, so a shell or a test can replace the capability without editing a screen.
Changed:    `src/app/ports/cloudAppFolderSync.ts`, `src/components/CloudAppFolderSyncPanel.tsx`, `src/components/DevelopmentScreen.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/improvements/entries/imp-457.ts`, `src/domain/improvements/prose/imp-457.ts`, `src/domain/improvements/claims/IMP-457.json`
Status:     active

## 2026-12-02 — The Sync Slice Lists Its Callbacks Once
Id:         IMP-458
Why:        Make adding a sync callback a one-line edit instead of three, so the value and its dependency list cannot drift apart.
Changed:    `src/hooks/workspaceStore/syncStateSlice.tsx`, `src/domain/improvements/entries/imp-458.ts`, `src/domain/improvements/prose/imp-458.ts`, `src/domain/improvements/claims/IMP-458.json`
Status:     active

## 2026-12-02 — IndexedDB Connections Close Through One Helper
Id:         IMP-459
Why:        Make closing a tracked database connection a single call, so a future store cannot close a connection while leaving it in the set the force-release path walks.
Changed:    `src/engine/storage/browserProbes.ts`, `src/storage/storageProbes.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/engine/storage/__tests__/closeTrackedDb.test.ts`, `src/domain/improvements/entries/imp-459.ts`, `src/domain/improvements/prose/imp-459.ts`, `src/domain/improvements/claims/IMP-459.json`
Status:     active

## 2026-12-02 — One Factory Fills An Empty Animal
Id:         IMP-460
Why:        Stop three callers from each carrying their own copy of the same twenty-line animal default block, so adding a field to `Animal` is one edit in one place.
Changed:    `src/domain/models.ts`, `src/components/BreedingScreen.tsx`, `src/domain/importers/herdBossImporter.ts`, `src/hooks/workspaceStore/useBreeding.ts`, `src/domain/__tests__/createEmptyAnimal.test.ts`, `src/domain/improvements/entries/imp-460.ts`, `src/domain/improvements/prose/imp-460.ts`, `src/domain/improvements/claims/IMP-460.json`
Status:     active

## 2026-12-02 — One Runner Owns The Tracked IndexedDB Transaction
Id:         IMP-461
Why:        Keep the active-transaction bookkeeping in one place so a new sync-channel write cannot forget to untrack on one of the three arms.
Changed:    `src/engine/storage/trackedTransaction.ts`, `src/storage/localSyncChannels.ts`, `src/storage/__tests__/runTrackedTx.test.ts`, `src/domain/improvements/entries/imp-461.ts`, `src/domain/improvements/prose/imp-461.ts`, `src/domain/improvements/claims/IMP-461.json`
Status:     active

## 2026-12-02 — The Outbox Envelope Is Built In One Place
Id:         IMP-462
Why:        Make the outbox envelope one construction, so a new entity write cannot omit the device id, logical counter, timestamp or record revision.
Changed:    `src/domain/syncOutbox.ts`, `src/hooks/workspaceStore/useEntityAdapters.ts`, `src/hooks/workspaceStore/useSpeciesProfileWrites.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/domain/__tests__/buildDiffEnvelope.test.ts`, `src/domain/improvements/entries/imp-462.ts`, `src/domain/improvements/prose/imp-462.ts`, `src/domain/improvements/claims/IMP-462.json`
Status:     active

## 2026-12-02 — A New Field Must Be Classified Before It Multiplies
Id:         IMP-465
Why:        The owner asked for every remaining cleanup idea to be executed, and warned about the one failure that has repeatedly made this log worse: it runs away in size whenever a field is added to it.…
Changed:    `src/domain/improvements/registryBudget.ts`, `src/domain/improvements/budget.json`, `src/domain/__tests__/registryBudget.test.ts`, `scripts/verify-improvements.ts`, `src/domain/improvements/README.md`, `src/domain/improvements/claims/IMP-465.json`, `src/domain/improvements/entries/imp-465.ts`, `src/domain/improvements/prose/imp-465.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — Every Explanation Lives In The Lazy Map, And The Registry Cannot Take It Back
Id:         IMP-466
Why:        The owner asked for the remaining cleanup in the improvement system to be carried out, and warned that every earlier attempt to shrink it was undone by the next field.…
Changed:    `src/domain/improvements/entries/imp-001.ts`, `src/domain/improvements/entries/imp-453.ts`, `src/domain/improvements/registry-part-01.ts`, `src/domain/improvements/rationales.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/__tests__/registryBudget.test.ts`, `src/domain/improvements/README.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `src/domain/improvements/claims/IMP-466.json`, `src/domain/improvements/entries/imp-466.ts`, `src/domain/improvements/prose/imp-466.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Ledger Keeps Decisions And Greps By Id
Id:         IMP-467
Why:        The log had become the place decisions went to disappear: a third of its lines were invariant checklists duplicating the registry, no contract heading carried the id so `grep IMP-450` found nothing, and a milestone section still called…
Changed:    `src/domain/ledgerContract.ts`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/types.ts`, `src/domain/improvements/registryBudget.ts`, `src/domain/improvements/rationales.ts`, `src/domain/__tests__/ledgerContract.test.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/improvements/README.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `src/domain/improvements/claims/IMP-467.json`, `src/domain/improvements/entries/imp-467.ts`, `src/domain/improvements/prose/imp-467.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Fold-In Advice Follows The Log And Counts What The Gate Checks
Id:         IMP-468
Why:        The advice only fired on the day it was written: every later run compared against a date no entry carried, so the fold-in check reported nothing while entries kept arriving in the same thread.…
Changed:    `src/domain/improvements/granularity.ts`, `src/domain/__tests__/granularity.test.ts`, `src/domain/improvements/claims/IMP-468.json`, `src/domain/improvements/entries/imp-468.ts`, `src/domain/improvements/prose/imp-468.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — Getting Started And One-Click Sample Data
Id:         IMP-469
Why:        The owner’s memo said the sample workspace is a testing convenience, not the new-user experience: a new keeper chooses, and sample and real records never mix silently.…
Changed:    `src/components/GettingStartedScreen.tsx`, `src/components/SampleDataNotice.tsx`, `src/components/HomeSpeciesScreen.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/ExternalImporterPanel.tsx`, `src/components/HerdScreen.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/herd/herdSelectors.ts`, `src/components/herdScreenStoreProps.ts`, `src/components/development/DestructiveResetLab.tsx`, `src/components/developmentScreenStoreProps.ts`, `src/components/WipedStorageRecoveryModal.tsx`, `src/components/routes/home.tsx`, `src/components/settingsScreenStoreProps.ts`, `src/App.tsx`, `src/domain/onboarding.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/useSpeciesDataActions.ts`, `src/hooks/workspaceStore/useBackupFileTransfers.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/hooks/workspaceStore/storeFacades.ts`, `src/storage/webSqliteAdapter.ts`, `src/storage/sampleSeedSnapshot.ts`, `src/components/__tests__/gettingStarted.render.test.tsx`, `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx`, `src/domain/__tests__/onboarding.test.ts`, `src/domain/improvements/claims/IMP-469.json`, `src/domain/improvements/entries/imp-469.ts`, `src/domain/improvements/prose/imp-469.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — Rule Cost Back In Budget, Every Route Figure Measured, Roo On The Current Format
Id:         IMP-470
Why:        The owner asked for every remaining item to be fixed until the audit could score 100, self-solving where possible, then to clean up the hand-offs and land it.
Changed:    `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.roo/rules/project.md`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `prompts/master_system_prompt.md`, `.aider.conf.yml`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/IOS_STORAGE_ROUTING.md`, `docs/agent/FULL_SWEEP_PHASES.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `docs/agent/README.md`, `scripts/verify-agent-config.ts`, `src/domain/improvements/claims/IMP-470.json`, `src/domain/improvements/entries/imp-470.ts`, `src/domain/improvements/prose/imp-470.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — One Backup Reader Per Entity Family
Id:         IMP-475
Why:        Restoring a backup is the one path where the app is trusted with everything a breeder has ever recorded, and it lived in a single function nobody could review one collection at a time.…
Changed:    `src/domain/syncAndExports.ts`, `src/domain/workspaceBackupParsing.ts`, `src/domain/improvements/claims/IMP-475.json`, `src/domain/improvements/entries/imp-475.ts`, `src/domain/improvements/prose/imp-475.ts`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/README.md`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Hub`s Encrypted Exports, Delta Guards And Folder Sync Are Tested
Id:         IMP-476
Why:        The hub is the one screen where the whole herd leaves the device, and its plain download and restore handlers were the only paths with a test: every passphrase branch, the photos archive, the caution panel`s own fallback and the entire…
Changed:    `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`, `src/components/ImportExportHubScreen.tsx`, `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/idleMaintenanceEffect.test.tsx`, `src/hooks/workspaceStore/useIdleMaintenance.ts`, `src/domain/improvements/rationales.ts`, `EXTRACTION_INVENTORY.md`, `vitest.config.ts`, `src/domain/improvements/claims/IMP-476.json`, `src/domain/improvements/entries/imp-476.ts`, `src/domain/improvements/prose/imp-476.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Failed Save, Unreadable Import, Lost Read And Silent Bridge Say So
Id:         IMP-481
Why:        The 2026-12-01 audit found 103 silent catches that no test executed, and these four slices were the ones where silence costs the user something they can see: a save that did not happen, animals missing after an import, a delta re-sent from…
Changed:    `src/hooks/useWorkspaceStore.ts`, `src/hooks/__tests__/persistenceFailureReporting.test.tsx`, `src/domain/importers/herdBossImporter.ts`, `src/domain/__tests__/herdBossImporter.test.ts`, `src/storage/localSyncChannels.ts`, `src/storage/opfsStorage.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/storageProtection.ts`, `src/engine/storage/opfsStream.ts`, `src/hooks/useLastRouteMemory.ts`, `src/storage/weatherForecast.ts`, `src/storage/__tests__/silentReadFailures.test.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts`, `src/native/pedigreeBridge.ts`, `src/native/pedigreeBridge.test.ts`, `src/storage/reminderScheduler.ts`, `src/storage/__tests__/reminderScheduler.test.ts`, `src/app/ports/incomingFile.tsx`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `docs/agent/SILENT_CATCH_REASONS.md`, `src/domain/improvements/claims/IMP-481.json`, `src/domain/improvements/entries/imp-481.ts`, `src/domain/improvements/prose/imp-481.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Make Every Module Hidability A Gate, Not A Habit
Id:         IMP-482
Why:        After the audit answered "which other route-less modules ship code a staying screen imports?", the owner asked for every finding to become a handoff — including the rule that a newly created module must be constructed so the hider can…
Changed:    `src/app/moduleHiderIds.ts`, `src/app/moduleSharedCode.ts`, `src/app/adminModuleReference.ts`, `src/app/README.md`, `src/app/__tests__/moduleHidability.test.ts`, `src/app/__tests__/hiddenOmissionPlan.test.ts`, `scripts/module-hidability.ts`, `scripts/verify-module-hidability.ts`, `scripts/hidden-omission-plan.ts`, `scripts/prerender.ts`, `scripts/siteIdentity.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-hidden-builds.ts`, `scripts/verify-indexability.ts`, `vite.config.ts`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `docs/agent/AGENT_READING_MAP.md`, `scripts/README.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/entries/imp-482.ts`, `src/domain/improvements/prose/imp-482.ts`, `src/domain/improvements/claims/IMP-482.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — One Collection Action Family Per Hook
Id:         IMP-483
Why:        These are the actions a screen calls to write one row, and they all look alike in a diff — which is exactly why one 991-line body was risky: a change to the waitlist save sat forty lines from the judge expense delete, and nothing but a…
Changed:    `src/hooks/workspaceStore/useCollectionActions.ts`, `src/hooks/workspaceStore/collectionActionDeps.ts`, `src/hooks/workspaceStore/collectionFinanceActions.ts`, `src/hooks/workspaceStore/collectionClientRegisterActions.ts`, `src/hooks/workspaceStore/collectionLogActions.ts`, `src/hooks/workspaceStore/collectionJudgeNotebookActions.ts`, `src/hooks/workspaceStore/collectionCrmReminderActions.ts`, `src/hooks/workspaceStore/collectionBackupImportActions.ts`, `src/hooks/workspaceStore/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-483.json`, `src/domain/improvements/entries/imp-483.ts`, `src/domain/improvements/prose/imp-483.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Print-Stage Sanitiser Reaches A Fixed Point And Reads Schemes Like The Parser
Id:         IMP-484
Why:        A printed page must not become a script host because a document was assembled one character at a time, and the person printing a pedigree should not lose their logo while that is guaranteed.
Changed:    `src/features/document-export/printStagePresenters.ts`, `src/components/PrintPreviewModal.tsx`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/suggestionsBacklog.ts`, `scripts/verify-indexability.ts`, `src/components/__tests__/printPreviewHelpers.test.ts`, `src/domain/__tests__/suggestionsBacklog.test.ts`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`
Status:     active

## 2026-12-02 — Tab, Session And Outbox Identifiers Come From The Platform CSPRNG
Id:         IMP-485
Why:        Two tabs or two queued operations should never share an identifier, and an identifier should not be guessable from the one beside it — even on a stripped-down WebView without a crypto API.
Changed:    `src/engine/primitives/randomToken.ts`, `src/engine/primitives/genericSync.ts`, `src/engine/primitives/index.ts`, `src/engine/storage/crossTabSync.ts`, `src/storage/crashLogger.ts`, `src/domain/models.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/storage/opfsStream.ts`, `src/native/pedigreeBridge.ts`, `src/components/SpeciesDashboardScreen.tsx`, `src/engine/__tests__/randomToken.test.ts`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Add Chore Form Stands On Its Own
Id:         IMP-486
Why:        The dashboard is the screen a breeder opens every day, and its size is why a one-field change meant reading a 150-line block of unrelated markup.…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/NewTaskForm.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-486.json`, `src/domain/improvements/entries/imp-486.ts`, `src/domain/improvements/prose/imp-486.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — One Group, One Fold-In Rule, A Hard Budget
Id:         IMP-487
Why:        A check that appears in seven entries is one definition, not seven proofs: nobody could see the repetition, and a fix to one copy could not be found.…
Changed:    `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-233.ts`, `src/domain/improvements/README.md`, `prompts/master_system_prompt.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `scripts/verify-improvements.ts`, `src/domain/__tests__/improvementRegistry.test.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `scripts/verify-inventory.ts`, `src/domain/improvements/claims/IMP-487.json`, `src/domain/improvements/entries/imp-487.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Breeding Checkoff Stands On Its Own
Id:         IMP-488
Why:        This is the slice the handoff's `next_action` pointed at: the task rows with their palpation and birth-checkoff trays. The row markup was the reason a one-line change to the tray meant scrolling through the row's title, metadata, highlight…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/TaskCheckoffTray.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-488.json`, `src/domain/improvements/entries/imp-488.ts`, `src/domain/improvements/prose/imp-488.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Hooks Floor Holds, And Four Untested Screens Speak For Themselves
Id:         IMP-489
Why:        The handoff existed because a passing aggregate hid a failing area: anyone reading only the totals would have concluded there was nothing to do while `verify:coverage` was red on hooks.…
Changed:    `src/hooks/workspaceStore/storeFacades.ts`, `src/hooks/__tests__/useKeyboardInset.test.ts`, `src/hooks/workspaceStore/__tests__/storeFacades.test.ts`, `src/components/__tests__/DeviceCapabilityCard.test.tsx`, `src/components/__tests__/HelpDocumentationModal.test.tsx`, `src/components/__tests__/CloudAppFolderSyncPanel.test.tsx`, `src/utils/__tests__/webPdfActions.test.ts`, `docs/plans/handoff-coverage-gaps.yaml`, `src/domain/improvements/claims/IMP-489.json`, `src/domain/improvements/entries/imp-489.ts`, `src/domain/improvements/prose/imp-489.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested
Id:         IMP-490
Why:        The first pass cleared the hooks floor and four screens but left the worker at 0 % and the two largest files barely half tested; a green aggregate would keep hiding that.…
Changed:    `src/storage/__tests__/archiveAndImportWorker.test.ts`, `src/storage/__tests__/archiveAndImportWorkerOpfs.test.ts`, `src/components/__tests__/herdScreenStoreProps.test.ts`, `src/components/__tests__/herdScreenPrintAndArchive.render.test.tsx`, `src/storage/__tests__/webSqliteAdapterJsonFallbackCollections.test.ts`, `src/storage/__tests__/support/collectionFixtures.ts`, `src/storage/__tests__/webSqliteAdapterCollections.test.ts`, `src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx`, `src/components/__tests__/CalendarIntegrationModals.render.test.tsx`, `src/components/__tests__/herdLightboxes.render.test.tsx`, `src/app/__tests__/pedigreePdfActions.test.ts`, `docs/plans/handoff-coverage-gaps-2.yaml`, `src/domain/improvements/claims/IMP-490.json`, `src/domain/improvements/entries/imp-490.ts`, `src/domain/improvements/prose/imp-490.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Chore Row Owns Its Header And Buttons
Id:         IMP-491
Why:        This is the unit the handoff's `next_action` named: the row header with its highlight note and the calendar/copy/delete actions. With the checkoff tray already extracted, a breeder-facing tweak to the due-date line or the delete button no…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/TaskRowChrome.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-491.json`, `src/domain/improvements/entries/imp-491.ts`, `src/domain/improvements/prose/imp-491.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Pairings Card Stands On Its Own
Id:         IMP-492
Why:        The handoff named two families left on this row: the CRM reminder cards and the breeding panels. The reminders are not on this screen — `crmSummary` is computed here only to feed `SpeciesPulseStrip`, and the reminder cards themselves…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-492.json`, `src/domain/improvements/entries/imp-492.ts`, `src/domain/improvements/prose/imp-492.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Cages Header And Toolbar Stand Alone
Id:         IMP-493
Why:        The cages block is where a breeder changes housing most often, and its header row carried every control while sitting above a 500-line board. Lifting the header means a change to the Board/List switch or the Add Location button no longer…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesCagesHeader.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-493.json`, `src/domain/improvements/entries/imp-493.ts`, `src/domain/improvements/prose/imp-493.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Backup Archive Proves Its Species Scope, Streaming And Photo Merge
Id:         IMP-494
Why:        The coverage plan that preceded this run was closed by its owner, and the successor handoff was live in another chat, so this slice took the largest unclaimed pool that protects breeder data.…
Changed:    `src/domain/__tests__/backupArchive.test.ts`, `src/domain/backupArchive.ts`, `src/domain/improvements/claims/IMP-494.json`, `src/domain/improvements/entries/imp-492.ts`, `src/domain/improvements/prose/imp-492.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Cage Occupant Chips Stand Alone
Id:         IMP-495
Why:        The list view is what a breeder scans when checking who is where, and the chips were the one part of a cage row that could move without dragging editing state along.…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/CageOccupantChips.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-495.json`, `src/domain/improvements/entries/imp-495.ts`, `src/domain/improvements/prose/imp-495.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Internal Docs Carry Both Halves, And The Gate Says So
Id:         IMP-498
Why:        A reader who does not know this codebase should be able to stop after the first section of any internal page and still understand what it is for, and an agent landing new work should get a red build instead of silently adding another…
Changed:    `scripts/audit-docs.ts`, `scripts/README.md`, `src/components/README.md`, `docs/README.md`, `docs/documentation-audit.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `docs/ARCHITECTURE_GUIDE.md`, `docs/HOW_TO_CREATE_A_RELEASE.md`, `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`, `docs/MISSION_GOALS.md`, `docs/THREAT_MODEL.md`, `docs/WORKFLOW_DEPLOYMENT.md`, `docs/code-spaghetti-audit.md`, `docs/contracts/store-contract.md`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/FULL_SWEEP_PHASES.md`, `docs/agent/IOS_STORAGE_ROUTING.md`, `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/agent/README.md`, `docs/agent/SILENT_CATCH_REASONS.md`, `docs/decisions/0001-destructive-restore.md`, `docs/decisions/0002-platform-depth-gates.md`, `docs/decisions/0003-retire-pre-rename-storage-names.md`, `docs/decisions/0004-defer-history-rewrite.md`, `src/domain/improvements/claims/IMP-498.json`, `src/domain/improvements/entries/imp-498.ts`, `src/domain/improvements/prose/imp-498.ts`, `IMPROVEMENTS.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The New Location Form Stands Alone
Id:         IMP-499
Why:        The new-location card was the last self-contained piece of the cages block, and it is where every housing change starts. It moves without touching the field state, so a half-typed label or an open advanced section behaves exactly as before…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/CagesNewCageForm.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-499.json`, `src/domain/improvements/entries/imp-499.ts`, `src/domain/improvements/prose/imp-499.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Shows Header Stands Alone
Id:         IMP-500
Why:        The shows heading carried the Add Show control and the block's drag affordance above a long list of show rows. Lifting it keeps a change to that row from meaning a scroll past every show, and leaves the editor and the row list as their own…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesShowsHeader.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-500.json`, `src/domain/improvements/entries/imp-500.ts`, `src/domain/improvements/prose/imp-500.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Sync Channels Leave Transaction Arms To One Runner
Id:         IMP-501
Why:        Keep transaction tracking in one place, so a call site cannot replace the untracking arms by accident and the two legitimate non-default settlements are stated instead of hand-coded.
Changed:    `src/engine/storage/trackedTransaction.ts`, `src/storage/localSyncChannels.ts`, `src/storage/__tests__/runTrackedTx.test.ts`, `src/domain/improvements/entries/imp-501.ts`, `src/domain/improvements/prose/imp-501.ts`, `src/domain/improvements/claims/IMP-501.json`
Status:     active

## 2026-12-02 — Dialogs Share One Shell
Id:         IMP-502
Why:        Make the modal contract one component, so a new dialog cannot forget `aria-modal`, the focus target or the backdrop rule, and a change to the shell reaches every dialog at once.
Changed:    `src/components/DialogShell.tsx`, `src/components/__tests__/DialogShell.test.tsx`, `src/components/WipedStorageRecoveryModal.tsx`, `src/components/SpeciesMigrationModal.tsx`, `src/components/SpeciesEditorModal.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/PWAInstallButton.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/components/MileageTaxPanel.tsx`, `src/domain/improvements/entries/imp-502.ts`, `src/domain/improvements/prose/imp-502.ts`, `src/domain/improvements/claims/IMP-502.json`
Status:     active

## 2026-12-02 — The Component Suites Share One ActiveSpeciesData Builder
Id:         IMP-503
Why:        Keep the per-species test view in one place, so a change to `ActiveSpeciesData` cannot leave ten drifting fixtures that compile but quietly disagree.
Changed:    `src/components/__tests__/activeSpeciesDataFixture.ts`, `src/components/__tests__/clientCrm.render.test.tsx`, `src/components/__tests__/clientCrm.deep.render.test.tsx`, `src/components/__tests__/screensSmoke.render.test.tsx`, `src/components/__tests__/reportsJournalBench.render.test.tsx`, `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`, `src/components/__tests__/speciesPanels.render.test.tsx`, `src/components/__tests__/speciesDashboardHub.render.test.tsx`, `src/components/__tests__/moduleGating.render.test.tsx`, `src/components/__tests__/judgeNotebook.render.test.tsx`, `src/components/__tests__/economicsLedger.render.test.tsx`, `src/components/__tests__/pedigreeExplorer.render.test.tsx`, `src/components/__tests__/journalScreen.deep.render.test.tsx`, `src/components/__tests__/feedLedger.render.test.tsx`, `src/components/__tests__/breedingScreen.deep.render.test.tsx`, `src/components/__tests__/herdRegistry.render.test.tsx`, `src/domain/improvements/entries/imp-503.ts`, `src/domain/improvements/prose/imp-503.ts`, `src/domain/improvements/claims/IMP-503.json`
Status:     active

## 2026-12-02 — The Cages List Body Moves Out
Id:         IMP-504
Why:        This was the largest piece left in the screen and the one every housing edit passes through. Lifting it whole keeps edit mode, the assign flow and the over-capacity prompt travelling together, so the screen composes instead of carrying 255…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesCagesList.tsx`, `src/components/speciesDashboard/CageOccupantChips.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-504.json`, `src/domain/improvements/entries/imp-504.ts`, `src/domain/improvements/prose/imp-504.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Bridge Diagnostics Channel Reaches A Reader
Id:         IMP-505
Why:        A diagnostic channel that only writes is worse than no channel: it looks like coverage. The audit found 105 reporting catches whose bodies the suite never executed, and the ones that report through this bridge could not be seen even when…
Changed:    `src/engine/bridge/platformBridge.ts`, `src/native/pedigreeBridge.ts`, `src/app/pedigreeAppWiring.ts`, `src/app/__tests__/bridgeDiagnosticDelivery.test.ts`, `docs/plans/handoff-error-reporting.yaml`, `src/domain/improvements/claims/IMP-505.json`, `src/domain/improvements/entries/imp-505.ts`, `src/domain/improvements/prose/imp-505.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Storage Failures Stop Reporting Into A Void
Id:         IMP-506
Why:        The pre-upgrade backup is the action a breeder runs before trusting an update with a season of records. A mirror that silently did not happen means "restore from the in-app vault" would come back empty exactly when it is needed, and the…
Changed:    `src/storage/opfsStorage.ts`, `src/hooks/workspaceStore/useSyncActions.ts`, `src/storage/__tests__/opfsVaultCorruption.test.ts`, `src/hooks/__tests__/syncOrchestration.test.tsx`, `docs/plans/handoff-error-reporting.yaml`, `src/domain/improvements/claims/IMP-506.json`, `src/domain/improvements/entries/imp-506.ts`, `src/domain/improvements/prose/imp-506.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Every Persistence Failure Path Has A Test That Produces It
Id:         IMP-507
Why:        An untested failure path is a promise nobody checks. The toast, the diagnostic ring and the "your data is safe" language all depend on these arms running, and the only way to know they still run is a test that makes the write fail on…
Changed:    `src/hooks/__tests__/breeding.test.ts`, `src/hooks/__tests__/careLogActions.test.ts`, `src/hooks/__tests__/taskAndCareLogWrites.test.tsx`, `src/hooks/__tests__/animalsCrud.test.ts`, `src/hooks/__tests__/entityAdapters.test.ts`, `src/hooks/__tests__/photoMutations.test.ts`, `src/hooks/__tests__/reservationSale.test.ts`, `src/hooks/__tests__/speciesDataActions.test.ts`, `src/hooks/__tests__/speciesProfileWrites.test.ts`, `src/hooks/__tests__/syncOrchestration.test.tsx`, `docs/plans/handoff-error-reporting.yaml`, `src/domain/improvements/claims/IMP-507.json`, `src/domain/improvements/entries/imp-507.ts`, `src/domain/improvements/prose/imp-507.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Silent Catch Has To Write Down Its Reason
Id:         IMP-508
Why:        A rule in a document is a suggestion. The audit had to measure the tree by hand to learn that nearly half the silent catches had no reason written down, which means the next reader has to do the same work to judge whether a swallowed error…
Changed:    `scripts/verify-silent-catches.ts`, `scripts/silent-catch-baseline.json`, `package.json`, `.github/workflows/ci.yml`, `AGENTS.md`, `docs/agent/SILENT_CATCH_REASONS.md`, `docs/agent/AGENT_READING_MAP.md`, `scripts/README.md`, `docs/plans/handoff-error-reporting.yaml`, `src/domain/improvements/claims/IMP-508.json`, `src/domain/improvements/entries/imp-508.ts`, `src/domain/improvements/prose/imp-508.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — The Feed Inventory Card Stands Alone
Id:         IMP-509
Why:        The feed card was the last non-cages block still written inline in the hub. It reads only the summary memo and the batch list, so it moves without touching any state, and the screen's render loop keeps one branch per card.
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesFeedBlock.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-509.json`, `src/domain/improvements/entries/imp-509.ts`, `src/domain/improvements/prose/imp-509.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Shows List Moves Out
Id:         IMP-510
Why:        The show rows carried four different actions and an E-Leg gallery inline in the hub. Lifting them leaves the editor and the hub's render loop as the only show-related code in the screen.
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesShowsList.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-510.json`, `src/domain/improvements/entries/imp-510.ts`, `src/domain/improvements/prose/imp-510.ts`, `EXTRACTION_INVENTORY.md`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Show Editor Header Stands Alone
Id:         IMP-511
Why:        The editor heading is the first thing a breeder reads when logging a show, and it was buried 650 lines into the screen. Lifting it is a start on the dialog, but the panel's size is the real finding: it reads about forty state variables and…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesShowEditorHeader.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-511.json`, `src/domain/improvements/entries/imp-511.ts`, `src/domain/improvements/prose/imp-511.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Show Withdrawal Warning Stands Alone
Id:         IMP-512
Why:        This is the warning a breeder must read before saving a show entry whose withdrawal period has not cleared. It was buried in a 620-line dialog that mixes show fields, per-animal results and E-Leg uploads;…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-512.json`, `src/domain/improvements/entries/imp-512.ts`, `src/domain/improvements/prose/imp-512.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Results Table Stands Alone
Id:         IMP-513
Why:        This is the table where placements, awards and E-Leg certificates are recorded. Lifting it out of the dialog leaves the show field grid and the save/cancel footer as the panel's only inline pieces, and the dialog stops being one 620-line…
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-513.json`, `src/domain/improvements/entries/imp-513.ts`, `src/domain/improvements/prose/imp-513.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Show Editor Panel Is Finally Out
Id:         IMP-514
Why:        The show dialog is now a composer: header, field grid, results table, withdrawal warning and footer each live in their own file, and nothing in it renders inline in the dashboard screen any more.
Changed:    `src/components/SpeciesDashboardScreen.tsx`, `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx`, `src/components/speciesDashboard/SpeciesShowFooter.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-514.json`, `src/domain/improvements/entries/imp-514.ts`, `src/domain/improvements/prose/imp-514.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Pedigree Scanner, The Image Optimizer And The Storage Seams Are Tested
Id:         IMP-515
Why:        One row per claimed file, each a single-run checkpoint: the scanner and its panel first because together they were the largest remaining hole and every branch is reachable without a device, then the optimizer because the batch importer is…
Changed:    `src/storage/__tests__/pedigreeOcrScanner.test.ts`, `src/components/__tests__/pedigreeOcrScannerPanel.render.test.tsx`, `src/storage/__tests__/webImageOptimizer.test.ts`, `src/storage/__tests__/storageProtection.test.ts`, `src/engine/storage/__tests__/browserStorageAdapters.test.ts`, `docs/plans/handoff-coverage-gaps-3.yaml`, `src/domain/improvements/claims/IMP-515.json`, `src/domain/improvements/entries/imp-515.ts`, `src/domain/improvements/prose/imp-515.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Rolling Backups Prove Themselves
Id:         IMP-516
Why:        These snapshots are what a breeder falls back on when the main save goes wrong, and until now only their absence was tested: the retention pass, the dehydration tier and the corrupt-record refusal had never executed.…
Changed:    `src/storage/storageProtection.ts`, `src/storage/__tests__/storageProtectionRollingBackups.test.ts`, `docs/plans/handoff-storage-protection-coverage.yaml`, `src/domain/improvements/claims/IMP-516.json`, `src/domain/improvements/entries/imp-516.ts`, `src/domain/improvements/prose/imp-516.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — Share And Sanitiser Inputs Are Refused At The Parser, Not After It
Id:         IMP-517
Why:        Clearing a security queue should mean the hole is gone, not that the alert was argued away. The person sharing a file into the app and the person printing a pedigree should both get the protection the code claims it gives them.
Changed:    `src/domain/suggestionsBacklog.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `scripts/verify-indexability.ts`, `src/features/document-export/printStagePresenters.ts`, `src/domain/shareTargetIntake.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/__tests__/suggestionsBacklog.test.ts`, `src/domain/__tests__/shareTargetIntake.test.ts`, `src/domain/__tests__/healthReference.test.ts`, `src/components/__tests__/printPreviewHelpers.test.ts`
Status:     active

## 2026-12-02 — Ten Bridge Failure Arms Finally Run
Id:         IMP-520
Why:        A diagnostic channel is only as good as the arms feeding it. Making the ring readable without testing what writes to it would have turned an invisible channel into a verified-looking one.
Changed:    `src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts`, `src/domain/improvements/claims/IMP-520.json`, `src/domain/improvements/entries/imp-520.ts`, `src/domain/improvements/prose/imp-520.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Startup Recovery And Folder Refusals Say What Happened
Id:         IMP-521
Why:        A recovery path that has never failed in a test is a recovery path nobody has run. The diagnostics exist precisely for the moment the keeper has a broken workspace, and the failure that matters is the one where the recovery silently does…
Changed:    `src/hooks/__tests__/startupHydrationRecovery.test.ts`, `src/hooks/__tests__/backupSyncFolderActions.test.tsx`, `src/domain/improvements/claims/IMP-521.json`, `src/domain/improvements/entries/imp-521.ts`, `src/domain/improvements/prose/imp-521.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Silent-Catch Rule Covers The Tooling Too
Id:         IMP-522
Why:        A gate that exempts the tooling is a gate with a hole where the enforcement lives. `verify-versions`, `verify-site-identity` and the other scripts fail closed by design, and a silent catch there is exactly the failure the rule exists to…
Changed:    `scripts/verify-silent-catches.ts`, `scripts/silent-catch-baseline.json`, `docs/agent/SILENT_CATCH_REASONS.md`, `src/domain/improvements/claims/IMP-522.json`, `src/domain/improvements/entries/imp-522.ts`, `src/domain/improvements/prose/imp-522.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Animal Editor Loses Its Photo, Archive and Species Bodies
Id:         IMP-523
Why:        The animal editor is being taken apart the same way the show editor was: each self-contained block becomes a file the modal composes, without changing a single rendered attribute.
Changed:    `src/components/AnimalEditorModal.tsx`, `src/components/animalEditor/AnimalEditorArchivePrompt.tsx`, `src/components/animalEditor/AnimalEditorPhotoSection.tsx`, `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-523.json`, `src/domain/improvements/entries/imp-523.ts`, `src/domain/improvements/prose/imp-523.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Provenance Of Every Allele Is Proven
Id:         IMP-524
Why:        This is the screen that tells a breeder which parent an allele came from and what a pairing may throw. A wrong provenance line sends someone to the wrong animal; an invented variety in the sandbox sends them to the wrong pairing.…
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngineProvenance.test.ts`, `docs/plans/handoff-coverage-genetics-engine.yaml`, `src/domain/improvements/claims/IMP-524.json`, `src/domain/improvements/entries/imp-524.ts`, `src/domain/improvements/prose/imp-524.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Animal Editor Genetics Leave, and the Form State Becomes One Reducer
Id:         IMP-525
Why:        The modal is now a composer of five animal-editor modules plus a reducer for what it edits; the row is finished and the handoff no longer carries AnimalEditorModal work.
Changed:    `src/components/AnimalEditorModal.tsx`, `src/components/animalEditor/AnimalEditorGeneticsSection.tsx`, `src/components/animalEditor/useAnimalEditorForm.ts`, `src/components/__tests__/animalEditorForm.test.tsx`, `src/components/README.md`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-525.json`, `src/domain/improvements/entries/imp-525.ts`, `src/domain/improvements/prose/imp-525.ts`, `MODULES.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Joints Get a Guide, and the Pages Say What Is True
Id:         IMP-527
Why:        A contributor adding a storage backend, a bridge verb, a screen, a format or a worker should not have to reverse-engineer the order the parts are plugged in, and a reader should not be told the store has 200 keys when it has 205.
Changed:    `docs/WIRING_GUIDE.md`, `docs/README.md`, `src/README.md`, `src/app/README.md`, `src/app/pedigreeAppWiring.ts`, `src/storage/README.md`, `src/storage/webSqliteAdapter.ts`, `src/native/README.md`, `src/native/pedigreeBridge.ts`, `src/hooks/useWorkspaceStore.ts`, `src/hooks/README.md`, `src/hooks/workspaceStore/README.md`, `src/features/README.md`, `src/components/routes/index.tsx`, `src/domain/README.md`, `src/domain/improvementRegistry.ts`, `src/app/ports/README.md`, `src/components/README.md`, `docs/agent/SANDBOX_GIT_REFS.md`, `docs/agent/AGENT_READING_MAP.md`, `docs/WORKFLOW_DEPLOYMENT.md`, `docs/ARCHITECTURE_GUIDE.md`, `docs/documentation-audit.md`, `docs/THREAT_MODEL.md`, `docs/decisions/0001-destructive-restore.md`, `docs/decisions/0004-defer-history-rewrite.md`, `docs/code-spaghetti-audit.md`, `docs/plans/handoff-docs-wiring-currency.yaml`, `src/domain/improvements/claims/IMP-527.json`, `src/domain/improvements/entries/imp-527.ts`, `src/domain/improvements/prose/imp-527.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — The HerdBoss Import Is One Runner Over Named Passes
Id:         IMP-529
Why:        Keep the HerdBoss import reviewable — one named pass per CSV family — without changing a single imported value, and without a reader having to hold 1,698 lines in their head to check one pass.
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/importers/herdBossRunState.ts`, `src/domain/improvements/entries/imp-529.ts`, `src/domain/improvements/prose/imp-529.ts`, `src/domain/improvements/claims/IMP-529.json`
Status:     active

## 2026-12-02 — Every Species Names Its Own Variety
Id:         IMP-530
Why:        These strings are what the app tells a breeder an animal looks like, and the conflict lines are what stop a contradictory pedigree from being recorded as fact.…
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngineTaxonomy.test.ts`, `docs/plans/handoff-coverage-genetics-taxonomy.yaml`, `src/domain/improvements/claims/IMP-530.json`, `src/domain/improvements/entries/imp-530.ts`, `src/domain/improvements/prose/imp-530.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Pages Around The App Say What Is True
Id:         IMP-531
Why:        A reader pressing a workflow button, staging a hosted build or packaging the wrapper should be following the tree that exists, not the one a page remembered.
Changed:    `.github/WORKFLOWS_GUIDE.md`, `.github/README.md`, `README.md`, `scripts/README.md`, `sites/README.md`, `android-wrapper/README.md`, `fastlane/README.md`, `prompts/preflight/uni/manifest/preflight.manifest.json`, `prompts/preflight/uni/run/release-plan.md`, `src/domain/humanAttentionRegister.ts`, `docs/HUMAN_ACK.md`, `docs/README.md`, `docs/plans/handoff-docs-peripheral-currency.yaml`, `src/domain/improvements/claims/IMP-531.json`, `src/domain/improvements/entries/imp-531.ts`, `src/domain/improvements/prose/imp-531.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — The Security Audit, the Install and the 404 Assertion Can Fail
Id:         IMP-532
Why:        The owner asked for a second pass over the work agents quietly step around. These were the items where the fix is a line and the risk is nil, so they were taken here rather than handed off;…
Changed:    `.github/workflows/security-audit.yml`, `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `.npmrc`, `AGENTS.md`, `package.json`, `package-lock.json`, `docs/agent/AGENT_READING_MAP.md`, `docs/plans/handoff-quiet-debt-mechanical.yaml`, `docs/plans/handoff-antigravity-structural-debt.yaml`, `src/domain/improvements/claims/IMP-532.json`, `src/domain/improvements/entries/imp-532.ts`, `src/domain/improvements/prose/imp-532.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Hub Block Map Is One Module Over One Typed Deps
Id:         IMP-533
Why:        Break the board’s biggest function into named parts without changing a single pixel or a single handler, so an agent or a reader can work on the pen card without holding the whole board in view.
Changed:    `src/components/SpeciesHubBlocks.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/domain/improvements/entries/imp-533.ts`, `src/domain/improvements/prose/imp-533.ts`, `src/domain/improvements/claims/IMP-533.json`
Status:     active

## 2026-12-02 — Component Failure Arms Show The User What Failed
Id:         IMP-534
Why:        These are the three places where a failure previously had no test at all, and each one is a moment where a user is already in trouble: a print summary that will not copy, a photo that will not load, an error report that will not package.…
Changed:    `src/components/__tests__/printPreviewCopyFailure.render.test.tsx`, `src/components/__tests__/animalPhotoGalleryHydrationFailure.render.test.tsx`, `src/components/__tests__/crashErrorBoundaryBundleFailure.render.test.tsx`, `src/domain/improvements/claims/IMP-534.json`, `src/domain/improvements/entries/imp-534.ts`, `src/domain/improvements/prose/imp-534.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Native Bridge Failure Arms Actually Run
Id:         IMP-535
Why:        A native call that fails on the phone is the one place a user cannot open a console: if the arm silently returns, the export or the print looks like a no-op.…
Changed:    `src/native/pedigreeBridgeDeadArms.test.ts`, `src/domain/improvements/claims/IMP-535.json`, `src/domain/improvements/entries/imp-532.ts`, `src/domain/improvements/prose/imp-532.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Storage, Sync And Worker Failure Arms Actually Run
Id:         IMP-536
Why:        Every one of these arms exists because the fallback is what keeps a user's data reachable on a bad day. An untested fallback is a promise nobody has checked, and the persistence reporter is how the support bundle learns the storage layer…
Changed:    `src/storage/__tests__/opfsDeadArms.test.ts`, `src/storage/__tests__/webSqliteAdapterRecovery.test.ts`, `src/storage/__tests__/archiveWorkerFallback.test.ts`, `src/storage/__tests__/capturedIdeasReadFailure.test.ts`, `src/storage/__tests__/localSyncHandleStoreFailure.test.ts`, `src/engine/storage/__tests__/opfsStream.test.ts`, `src/engine/storage/__tests__/storageOperationParity.test.ts`, `src/domain/improvements/claims/IMP-536.json`, `src/domain/improvements/entries/imp-533.ts`, `src/domain/improvements/prose/imp-533.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Wiring Guide Cannot Drift Silently
Id:         IMP-537
Why:        The wiring guide is only useful while its pointers land on real sections; the gate now fails the build when one stops doing that, instead of waiting for a reader to notice.
Changed:    `scripts/audit-docs.ts`, `scripts/README.md`, `docs/WIRING_GUIDE.md`, `src/app/pedigreeAppWiring.ts`, `src/domain/improvements/claims/IMP-537.json`, `src/domain/improvements/entries/imp-537.ts`, `src/domain/improvements/prose/imp-537.ts`, `IMPROVEMENTS.md`, `MODULES.md`
Status:     active

## 2026-12-02 — A Merge Cannot Inherit A Red It Could Have Caught
Id:         IMP-538
Why:        The reported cost was not one red gate; it was the repeated pattern of landing green, merging, and inheriting someone else's red with no way to tell whose it was.…
Changed:    `scripts/registry-entries.ts`, `scripts/pre-merge-check.ts`, `scripts/merge-chunk-budget.mjs`, `scripts/install-git-hooks.mjs`, `.githooks/pre-push`, `.gitattributes`, `docs/AGENT_RULES_GENERATED_FILES.md`, `src/domain/improvements/claims/IMP-538.json`, `src/domain/improvements/entries/imp-538.ts`, `src/domain/improvements/prose/imp-538.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Shell Dialogs Live In ShellModals, Not The Boot-Locked App
Id:         IMP-539
Why:        Let a dialog change without editing — and rehashing — the boot-locked shell, while keeping every pixel and every handler exactly as it was.
Changed:    `src/App.tsx`, `src/components/ShellModals.tsx`, `src/domain/improvements/entries/imp-539.ts`, `src/domain/improvements/prose/imp-539.ts`, `src/domain/improvements/claims/IMP-539.json`
Status:     active

## 2026-12-02 — The Sample Purges, Herd Workbench And Storage Exports Are Tested
Id:         IMP-540
Why:        One row per claimed file, each a single-run checkpoint, picked by dark lines on the current report rather than by the request's stale premise. The order follows what a keeper hits: the sample purges first because a wrong one erases real…
Changed:    `src/domain/__tests__/sampleDataPurge.test.ts`, `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`, `src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx`, `src/components/__tests__/printPreviewModes.render.test.tsx`, `src/components/__tests__/importExportHubModes.render.test.tsx`, `src/storage/__tests__/webSqliteAdapterDarkPaths.test.ts`, `docs/plans/handoff-coverage-gaps-4.yaml`, `src/domain/improvements/claims/IMP-540.json`, `src/domain/improvements/entries/imp-540.ts`, `src/domain/improvements/prose/imp-540.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Header Overflow Popover Lives In ShellModals
Id:         IMP-541
Why:        Finish clearing app-level chrome out of the boot-locked shell so the header popover can change without rehashing `src/App.tsx`, with its rendering untouched.
Changed:    `src/App.tsx`, `src/components/ShellModals.tsx`, `src/domain/improvements/entries/imp-541.ts`, `src/domain/improvements/prose/imp-541.ts`, `src/domain/improvements/claims/IMP-541.json`
Status:     active

## 2026-12-02 — Each Report Family Builds Its Own Body
Id:         IMP-542
Why:        Break the report generator into the modules its builders actually cluster into, so a reader or an agent can work on one report family without loading three thousand lines, and prove the generated reports did not change.
Changed:    `src/domain/reportGenerators.ts`, `src/domain/reportGenerators/reportContext.ts`, `src/domain/reportGenerators/reportHelpers.ts`, `src/domain/reportGenerators/reports/birthCalendarReports.ts`, `src/domain/reportGenerators/reports/rosterReports.ts`, `src/domain/reportGenerators/reports/incomeReports.ts`, `src/domain/reportGenerators/reports/weightReports.ts`, `src/domain/reportGenerators/reports/breedingReports.ts`, `src/domain/reportGenerators/reports/healthReports.ts`, `src/domain/reportGenerators/reports/stockReports.ts`, `src/domain/reportGenerators/reports/economicsReports.ts`, `src/domain/reportGenerators/reports/crmReports.ts`, `src/domain/__tests__/reportModules.test.ts`, `src/domain/improvements/entries/imp-542.ts`, `src/domain/improvements/prose/imp-542.ts`, `src/domain/improvements/claims/IMP-542.json`
Status:     active

## 2026-12-02 — Every Half-Filled Allele And Every Predicted Litter Is Proven
Id:         IMP-543
Why:        These are the sentences a breeder acts on: which parent an allele came from decides whether a pedigree is believed, and the pairing odds decide whether a mating is worth doing.…
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngineProvenanceAutosomal.test.ts`, `src/domain/__tests__/geneticsEnginePairingSimulation.test.ts`, `docs/plans/handoff-coverage-connectivity-pwa.yaml`, `src/domain/improvements/claims/IMP-543.json`, `src/domain/improvements/entries/imp-543.ts`, `src/domain/improvements/prose/imp-543.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The `receipts` Trigger Opens A Reply With Its Evidence And Never Gates It
Id:         IMP-544
Why:        Answer from evidence, and say what that evidence is before the conclusion — without ever turning a reporting habit into a check that can fail or block a mission.
Changed:    `AGENTS.md`, `docs/RECEIPTS_SKILL.md`, `docs/README.md`, `docs/agent/AGENT_READING_MAP.md`, `scripts/audit-docs.ts`, `src/domain/improvements/entries/imp-544.ts`, `src/domain/improvements/prose/imp-544.ts`, `src/domain/improvements/claims/IMP-544.json`
Status:     active

## 2026-12-02 — The PDF Writer Byte Helpers And File Tail Are Two Modules
Id:         IMP-545
Why:        Take the byte-level plumbing out of the PDF exporter so a reader can work on the pedigree layout without scrolling past ASCII folding and xref offsets, without changing a single byte of a printed pedigree.
Changed:    `src/domain/pdfExporter.ts`, `src/domain/pdf/pdfPrimitives.ts`, `src/domain/pdf/pdfDocument.ts`, `src/domain/__tests__/pdfPrimitives.test.ts`, `src/domain/__tests__/pdfDocument.test.ts`, `src/domain/improvements/entries/imp-545.ts`, `src/domain/improvements/prose/imp-545.ts`, `src/domain/improvements/claims/IMP-545.json`
Status:     active

## 2026-12-02 — Both Backup Builders Share One Photo Layout
Id:         IMP-546
Why:        Collapse the audit's photo-manifest duplication pair without changing what a photos-only or full backup archive contains, so path and manifest changes are made in one place.
Changed:    `src/domain/backupArchive.ts`, `src/domain/improvements/entries/imp-546.ts`, `src/domain/improvements/prose/imp-546.ts`, `src/domain/improvements/claims/IMP-546.json`
Status:     active

## 2026-12-02 — One Dependency List For Both Delta-Sync Callbacks
Id:         IMP-547
Why:        Answer the audit's sync-action duplication row against the code: no cross-file key list exists, but the in-file duplicate forced by the same sync dependencies is gone.
Changed:    `src/hooks/workspaceStore/useSyncActions.ts`, `src/domain/improvements/entries/imp-547.ts`, `src/domain/improvements/prose/imp-547.ts`, `src/domain/improvements/claims/IMP-547.json`
Status:     active

## 2026-12-02 — The Sync Outbox Splits Into Its Diffing And Merge Halves
Id:         IMP-548
Why:        Split the sync engine along the seam it already had — computing changes versus replaying them — so the merge switch can be read and changed without scrolling past the diff, with no change to a single queued operation or merged record.
Changed:    `src/domain/syncOutbox.ts`, `src/domain/syncOutbox/diffing.ts`, `src/domain/syncOutbox/merge.ts`, `src/domain/__tests__/syncOutboxDiffing.test.ts`, `src/domain/__tests__/syncOutboxMerge.test.ts`, `src/domain/improvements/entries/imp-548.ts`, `src/domain/improvements/prose/imp-548.ts`, `src/domain/improvements/claims/IMP-548.json`
Status:     active

## 2026-12-02 — The Last Species Name Their Varieties
Id:         IMP-549
Why:        A goat breeder, a pig breeder and a chinchilla breeder all read the same variety label the rabbit breeder sees; before this, five species and several rabbit colours had no test at all, so a rename or a reordered branch could mislabel an…
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngineSpeciesVarieties.test.ts`, `docs/plans/handoff-coverage-genetics-remainder.yaml`, `src/domain/improvements/claims/IMP-549.json`, `src/domain/improvements/entries/imp-549.ts`, `src/domain/improvements/prose/imp-549.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The HerdBoss Importer Is Its Entry, Its Vocabulary And Its Three Passes
Id:         IMP-550
Why:        Let someone read or change one import pass without scrolling past a species synonym table and a sex parser, with no change to a single imported animal, care log or diagnostic line.
Changed:    `src/domain/importers/herdBossImporter.ts`, `src/domain/importers/herdBossNormalization.ts`, `src/domain/importers/herdBossTables.ts`, `src/domain/__tests__/herdBossNormalization.test.ts`, `src/domain/__tests__/herdBossTables.test.ts`, `src/domain/improvements/entries/imp-550.ts`, `src/domain/improvements/prose/imp-550.ts`, `src/domain/improvements/claims/IMP-550.json`
Status:     active

## 2026-12-02 — One Transaction Runner For Five Storage Modules
Id:         IMP-551
Why:        Answer the plan's storage-row verdict: the copies do differ in their diagnostics, but the runner can carry those differences, so the five copies collapse onto it without changing what any failure reports.
Changed:    `src/engine/storage/trackedTransaction.ts`, `src/engine/storage/browserStorageAdapters.ts`, `src/storage/crashLogger.ts`, `src/storage/capturedIdeasStore.ts`, `src/storage/storageProtection.ts`, `src/storage/sqliteIdbPersistence.ts`, `src/domain/improvements/entries/imp-551.ts`, `src/domain/improvements/prose/imp-551.ts`, `src/domain/improvements/claims/IMP-551.json`
Status:     active

## 2026-12-02 — The Web SQLite Adapter Is Its Migrations, Its Engine Loader And Its Photo Readers
Id:         IMP-552
Why:        Let someone change a migration column or a photo-read query without scrolling past an engine loader and six near-identical readers, with no change to a migrated database or a rendered photo.
Changed:    `src/storage/webSqliteAdapter.ts`, `src/storage/webSqliteRuntime.ts`, `src/storage/webSqliteSchema.ts`, `src/storage/webSqlitePhotoReads.ts`, `src/storage/__tests__/webSqliteRuntime.test.ts`, `src/storage/__tests__/webSqliteSchema.test.ts`, `src/storage/__tests__/webSqlitePhotoReads.test.ts`, `src/domain/improvements/entries/imp-552.ts`, `src/domain/improvements/prose/imp-552.ts`, `src/domain/improvements/claims/IMP-552.json`
Status:     active

## 2026-12-02 — One Focal-Point Sum For Two Viewports, And The Preview Gestures Moved Out
Id:         IMP-553
Why:        Close the plan's viewport row with a seam chosen from repo precedent rather than left pending, and shrink the 1,000-line band by the one extraction the set actually holds.
Changed:    `src/features/viewport/zoomFocalPoint.ts`, `src/components/printPreviewGestures.ts`, `src/components/PedigreeScreen.tsx`, `src/components/PrintPreviewModal.tsx`, `src/domain/improvements/entries/imp-553.ts`, `src/domain/improvements/prose/imp-553.ts`, `src/domain/improvements/claims/IMP-553.json`
Status:     active

## 2026-12-02 — The Last Genetics Answers Have A Test
Id:         IMP-554
Why:        A breeder reads the shorthand genotype and the Coat Explorer verdict before breeding; the chinchilla lethals and the ferret deafness warning are the answers that must never be missing, and a queen’s proven X is what turns a half-filled…
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngineRemainder.test.ts`, `docs/plans/handoff-coverage-genetics-rest.yaml`, `src/domain/improvements/claims/IMP-554.json`, `src/domain/improvements/entries/imp-554.ts`, `src/domain/improvements/prose/imp-554.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Adapter Writes Entities Through One Base Class
Id:         IMP-555
Why:        Let someone change how one record type is written, or add another, without scrolling past sixty near-identical methods for the other forty record types.
Changed:    `src/storage/webSqliteAdapter.ts`, `src/storage/webSqliteEntityWrites.ts`, `src/storage/__tests__/webSqliteEntityWrites.test.ts`, `src/domain/improvements/entries/imp-555.ts`, `src/domain/improvements/prose/imp-555.ts`, `src/domain/improvements/claims/IMP-555.json`
Status:     active

## 2026-12-02 — The Genetics Remainder Reads Like The Screen
Id:         IMP-556
Why:        These are the last answers a breeder reads off a recorded pair: which parent an allele came from, which kit proved it, and whether the sex-linked percentages can be trusted yet.
Changed:    `src/domain/geneticsEngine.ts`, `src/domain/__tests__/geneticsEngineProvenanceRemainder.test.ts`, `docs/plans/handoff-coverage-genetics-provenance.yaml`, `src/domain/improvements/claims/IMP-556.json`, `src/domain/improvements/entries/imp-556.ts`, `src/domain/improvements/prose/imp-556.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Herd List Derives In Its Own Module
Id:         IMP-557
Why:        Let someone change how the herd list counts, filters or sorts without scrolling through three thousand lines of markup, and let that maths be tested without mounting the screen.
Changed:    `src/components/HerdScreen.tsx`, `src/components/herd/herdSelectors.ts`, `src/components/__tests__/herdSelectors.test.ts`, `src/domain/improvements/entries/imp-557.ts`, `src/domain/improvements/prose/imp-557.ts`, `src/domain/improvements/claims/IMP-557.json`
Status:     active

## 2026-12-02 — The Boot Path Says What Happened
Id:         IMP-558
Why:        A boot that recovers, a link that points at a deleted pen and a background repair all happen before the owner reads a word — so the sentences they see when something went wrong have to be exactly the ones this suite pins.
Changed:    `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/__tests__/startupHydrationRemainder.test.ts`, `docs/plans/handoff-coverage-startup-hydration.yaml`, `src/domain/improvements/claims/IMP-558.json`, `src/domain/improvements/entries/imp-558.ts`, `src/domain/improvements/prose/imp-558.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Herd Screen Is A Composition Shell
Id:         IMP-559
Why:        Let someone change how the herd list looks, or how a modal behaves, without scrolling through three thousand lines of markup, and let each panel be tested on its own without mounting the whole screen.
Changed:    `src/components/HerdScreen.tsx`, `src/components/herd/AnimalProfileView.tsx`, `src/components/herd/HerdCarrierFilter.tsx`, `src/components/herd/HerdBulkActionBar.tsx`, `src/components/herd/HerdListCard.tsx`, `src/components/herd/HerdOverlays.tsx`, `src/components/__tests__/herdBulkActionBar.test.tsx`, `src/components/__tests__/herdCarrierFilter.test.tsx`, `src/components/__tests__/herdPanels.render.test.tsx`, `src/domain/improvements/entries/imp-559.ts`, `src/domain/improvements/prose/imp-559.ts`, `src/domain/improvements/claims/IMP-559.json`
Status:     active

## 2026-12-02 — Show Class Brackets Use Calendar Months And The Local Day
Id:         IMP-562
Why:        The age class printed on the entry form and on the remark cards is what a judge reads off the cage card, so a bracket that is one class young is a wrong entry, not a cosmetic label.
Changed:    `src/domain/woolFiber.ts`, `src/domain/showDocuments.ts`, `src/domain/__tests__/showClassAgeBrackets.test.ts`, `src/domain/improvements/claims/IMP-562.json`, `src/domain/improvements/prose/imp-562.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Portable Bundle Fingerprint Binds The Entries, Not A Line Layout
Id:         IMP-563
Why:        The portable bundle is what a breeder carries off the device when storage is failing. Its digest is the only thing separating a real backup from a hand-edited one, so it has to bind what will be written, not a text form that stored data…
Changed:    `src/engine/storage/resilientStorageAdapter.ts`, `src/engine/storage/__tests__/portableBundleIntegrity.test.ts`, `src/domain/improvements/claims/IMP-563.json`, `src/domain/improvements/prose/imp-563.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Calendar Exports Fold Content Lines And Normalise An Offset Stamp
Id:         IMP-564
Why:        A calendar feed exists to be read by another program. A file that only looks right in the app that wrote it, and loses the description or the timestamp everywhere else, is a broken export even though nothing in this app complained.
Changed:    `src/features/ics-calendar/icsBuilder.ts`, `src/features/ics-calendar/__tests__/icsLineFolding.test.ts`, `src/engine/codecs/textFormats.ts`, `src/domain/calendarExport.ts`, `src/domain/__tests__/calendarExport.test.ts`, `src/app/README.md`, `docs/knowledge/05-engine-features-app.md`, `src/app/pedigreeAppWiring.ts`, `src/app/moduleSharedCode.ts`, `src/app/adminModuleReference.ts`, `src/domain/improvements/claims/IMP-564.json`, `src/domain/improvements/prose/imp-564.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Two Gates That Reported PASS On A Real Violation Now Fail Closed
Id:         IMP-565
Why:        A gate that cannot fail is worse than no gate: it is the reason nobody looks. Both of these are the only enforcement of a rule stated in prose, so a silent PASS is exactly how the rule stops being true.
Changed:    `scripts/verify-facades.ts`, `scripts/verify-contract-changelog.ts`, `docs/contracts/store-contract.md`, `src/domain/__tests__/gateScriptsFailClosed.test.ts`, `src/domain/improvements/claims/IMP-565.json`, `src/domain/improvements/prose/imp-565.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Project Describes Itself, and the Dev Preview Is Styled
Id:         IMP-566
Why:        Let a new reader (person or assistant) understand the whole project from one document that cannot quietly go stale, and let a developer trust that the preview they are styling is the app they will ship.
Changed:    `vite.config.ts`, `scripts/knowledge-base.ts`, `KNOWLEDGE_BASE.md`, `docs/knowledge/02-frontend.md`, `docs/knowledge/09-evaluation-and-review.md`, `src/domain/improvements/entries/imp-566.ts`, `src/domain/improvements/prose/imp-566.ts`, `src/domain/improvements/claims/IMP-566.json`
Status:     active

## 2026-12-02 — The Update Machinery Answers Even When Nothing Happens
Id:         IMP-567
Why:        A stale build that keeps loading itself, an update check fired from a tab the owner marked offline, and a cache purge that must never touch keeper data are exactly the cases nobody sees when they work — so they need tests, not hope.
Changed:    `src/storage/pwaUpdateManager.ts`, `src/storage/__tests__/pwaUpdateRemainder.test.ts`, `docs/plans/handoff-coverage-pwa-update.yaml`, `src/domain/improvements/claims/IMP-567.json`, `src/domain/improvements/entries/imp-567.ts`, `src/domain/improvements/prose/imp-567.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Economics Screen Is A Composition Shell
Id:         IMP-568
Why:        Let someone change one economics section — its KPIs, its filter bar, or a modal field — without scrolling through three thousand lines of markup, and let each section be tested on its own.
Changed:    `src/components/EconomicsLedgerScreen.tsx`, `src/components/economics/EconomicsHeaderBar.tsx`, `src/components/economics/LedgerTab.tsx`, `src/components/economics/ProcessingTab.tsx`, `src/components/economics/ProjectsTab.tsx`, `src/components/economics/EconomicsModals.tsx`, `src/components/__tests__/economicsHeaderBar.render.test.tsx`, `src/components/__tests__/ledgerTab.render.test.tsx`, `src/components/__tests__/processingTab.render.test.tsx`, `src/components/__tests__/projectsTab.render.test.tsx`, `src/components/__tests__/economicsModals.render.test.tsx`, `src/components/__tests__/support/economicsFixture.tsx`, `src/domain/improvements/entries/imp-568.ts`, `src/domain/improvements/prose/imp-568.ts`, `src/domain/improvements/claims/IMP-568.json`
Status:     active

## 2026-12-02 — An Inch Mark In A Cell Stops Swallowing The Next Row
Id:         IMP-569
Why:        Notes with measurements are ordinary in this data ("5\" ear span", "12\" pipe"), and a spreadsheet that quietly loses the rows after the first inch mark is worse than one that refuses the file.
Changed:    `src/features/csv-importer/csvParser.ts`, `src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts`, `src/domain/improvements/claims/IMP-569.json`, `src/domain/improvements/prose/imp-569.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — Imported Numbers Read A Decimal Comma Instead Of Rescaling It
Id:         IMP-570
Why:        A weight that imports ten times too heavy is invisible in the table and wrong in every downstream calculation — growth curves, dosage, judging. The import is the one place it can be caught.
Changed:    `src/features/csv-importer/csvParser.ts`, `src/features/csv-importer/csvImporter.ts`, `src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts`, `src/domain/improvements/claims/IMP-570.json`, `src/domain/improvements/prose/imp-570.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Last Provenance Questions And The iPhone Install Guide
Id:         IMP-571
Why:        A breeder is told “dam” or “offspring” on an allele nobody typed in, and a phone owner is told how to install the app — both are sentences that must be right the first time, on a device where the reader cannot debug them.
Changed:    `src/domain/__tests__/geneticsEngineFinalArms.test.ts`, `src/components/__tests__/pwaInstallDialog.render.test.tsx`, `src/domain/geneticsEngine.ts`, `src/components/PWAInstallButton.tsx`, `docs/plans/handoff-coverage-genetics-final.yaml`, `src/domain/improvements/claims/IMP-571.json`, `src/domain/improvements/entries/imp-571.ts`, `src/domain/improvements/prose/imp-571.ts`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Coverage Ratchet Closes: Nothing Left Dark Without A Reason
Id:         IMP-573
Why:        A coverage ratchet that never states where it stops is just a standing promise; this entry is the statement — the last dark lines are either tested through what the app actually calls, or named with the reason they cannot be.
Changed:    `src/storage/__tests__/pwaUpdateFinalSeams.test.ts`, `src/storage/__tests__/pwaUpdateRemainder.test.ts`, `src/components/__tests__/pwaInstallDialog.render.test.tsx`, `src/domain/__tests__/geneticsEngineFinalArms.test.ts`, `docs/agent/COVERAGE_DARK_LINES.md`, `vitest.config.ts`, `src/domain/improvements/claims/IMP-573.json`, `src/domain/improvements/entries/imp-573.ts`, `src/domain/improvements/prose/imp-573.ts`, `docs/plans/handoff-coverage-close.yaml`, `IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Judge's Notebook Is A Composition Shell
Id:         IMP-574
Why:        Let someone change one judge-notebook panel — a filter, an editor field, a print preview — without scrolling through nearly three thousand lines that mix nine regions with the state they share.
Changed:    `src/components/JudgeNotebookScreen.tsx`, `src/components/judge/JudgeHeader.tsx`, `src/components/judge/JudgeShowsTab.tsx`, `src/components/judge/JudgeContractsTab.tsx`, `src/components/judge/JudgeExpensesTab.tsx`, `src/components/judge/JudgeClubsTab.tsx`, `src/components/judge/JudgeAssignmentModal.tsx`, `src/components/judge/JudgeClubModal.tsx`, `src/components/judge/JudgeExpenseModal.tsx`, `src/components/judge/JudgePrintPreviews.tsx`, `src/components/judge/judgeNotebookTypes.ts`, `src/components/judge/judgeStatusTone.ts`, `src/components/README.md`
Status:     active

## 2026-12-02 — A Metadata-Only Save Keeps The Tag And Receipt Photo Previews
Id:         IMP-575
Why:        A thumbnail is what the list renders; losing it turns every feed bag and receipt into a blank placeholder after an unrelated text edit, and the loss is invisible until the user scrolls that screen.
Changed:    `src/storage/sqliteRowWriters.ts`, `src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts`, `src/domain/improvements/claims/IMP-575.json`, `src/domain/improvements/prose/imp-575.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Timed-Out Background Job Rejects Instead Of Hanging Forever
Id:         IMP-576
Why:        The timeout exists so a wedged archive job fails loudly instead of holding the UI hostage. A branch that leaves the promise pending is worse than no timeout at all: the user cannot retry, cannot see why, and the app looks frozen.
Changed:    `src/storage/offThreadWorkerClient.ts`, `src/storage/__tests__/workerTimeoutRejectsJob.test.ts`, `src/domain/improvements/claims/IMP-576.json`, `src/domain/improvements/prose/imp-576.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Calendar Client Ships With The App, And A Returning Tab Connects Silently
Id:         IMP-577
Why:        The owner asked whether an end user could get a calendar connection "with the token which is a few clicks", or whether they would "have to go dig through some pages to find a key and bring it back" — and then drew the line this work has to…
Changed:    `src/utils/googleCalendarClient.ts`, `src/app/pedigreeCalendarClient.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`, `src/components/SettingsAndSyncScreen.tsx`, `src/utils/__tests__/googleCalendarOAuth.test.ts`, `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`, `src/domain/improvements/claims/IMP-577.json`, `src/domain/improvements/entries/imp-577.ts`, `src/domain/improvements/prose/imp-577.ts`, `docs/knowledge/01-system-overview.md`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Receipt Batch Reader Keeps One Id-Only Path
Id:         IMP-578
Why:        A reader that claims to be id-only has to be id-only in the code a maintainer reads, and a repository that ships a file called `zzRepro…` is telling every future agent that scratch copies are acceptable there.
Changed:    `src/storage/webSqlitePhotoReads.ts`, `src/storage/__tests__/webSqlitePhotoReads.test.ts`, `src/domain/improvements/claims/IMP-578.json`, `src/domain/improvements/entries/imp-578.ts`, `src/domain/improvements/prose/imp-578.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — A Lightweight Read Refuses A Preview Over The Cap
Id:         IMP-579
Why:        The cap exists so a per-photo preview cannot quietly become a full image retained for the whole session on a phone; a read path that skips it defeats the budget the memory gate measures, and the person who pays is the one whose tab gets…
Changed:    `src/storage/sqliteSnapshotReaders.ts`, `src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts`, `src/domain/improvements/claims/IMP-579.json`, `src/domain/improvements/entries/imp-579.ts`, `src/domain/improvements/prose/imp-579.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Hidden Payload Audit Records Each File’s Upstream
Id:         IMP-580
Why:        Make the vendored-payload audit prove provenance as well as bytes, so swapping a file for an older upstream version is a failing gate rather than a valid hash.
Changed:    `scripts/hidden-payload-manifest.ts`, `scripts/hidden-payload-manifest.json`, `scripts/verify-module-hidability.ts`, `src/app/__tests__/hiddenPayloadManifest.test.ts`, `scripts/knowledge-base.ts`, `THIRD_PARTY_NOTICES.md`, `KNOWLEDGE_BASE.md`, `src/domain/improvements/entries/imp-580.ts`, `src/domain/improvements/prose/imp-580.ts`, `src/domain/improvements/claims/IMP-580.json`
Status:     active

## 2026-12-02 — The Claim Gates Read The Newest Fetched Ref, Not A Frozen origin/main
Id:         IMP-581
Why:        A tool that measures sync state against a ref it never fetched into reports the opposite of the truth on the one checkout that needs it most, and the false answer looks exactly like a real gate failure.…
Changed:    `scripts/registry-entries.ts`, `scripts/improvement-id.ts`, `scripts/README.md`, `src/domain/improvements/claims/IMP-581.json`, `src/domain/improvements/entries/imp-581.ts`, `src/domain/improvements/prose/imp-581.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — The Pedigree Workbench, Settings Hub And Remaining Engine Seams Are Tested
Id:         IMP-582
Why:        A slice picked by measurement, not by the request’s premise: the report ranks PedigreeScreen (161 dark lines) and SettingsAndSyncScreen (160) first, then pdfDocumentExtractor (114), opfsStream (102) and dataHealthCheck (101), with…
Changed:    `src/components/__tests__/pedigreeScreenModes.render.test.tsx`, `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`, `src/engine/primitives/__tests__/pdfDocumentExtractor.test.ts`, `src/engine/storage/__tests__/opfsStream.test.ts`, `src/domain/__tests__/dataHealthCheck.test.ts`, `src/storage/__tests__/feedTagOcr.test.ts`, `docs/plans/handoff-coverage-gaps-5.yaml`, `src/domain/improvements/claims/IMP-582.json`, `src/domain/improvements/entries/imp-582.ts`, `src/domain/improvements/prose/imp-582.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-02 — A Logical Counter Never Reverses Under A Refused Storage Write
Id:         IMP-583
Why:        The outbox is the list of changes another device has not seen yet. Trimming it is safe only because the counter proves the change already left the device;…
Changed:    `src/storage/localSyncChannels.ts`, `src/storage/__tests__/logicalCounterMonotonic.test.ts`, `src/domain/improvements/claims/IMP-583.json`, `src/domain/improvements/entries/imp-583.ts`, `src/domain/improvements/prose/imp-583.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — The Same-Entity Operation Order Is One Total Key
Id:         IMP-584
Why:        Sync promises that two devices holding the same changes show the same record. An ordering that depends on which delta happened to arrive first breaks that promise quietly: the animal is 60 g on one phone and 70 g on the other with nothing…
Changed:    `src/engine/primitives/genericSync.ts`, `src/domain/__tests__/sameEntityOrderTransitive.test.ts`, `src/domain/improvements/claims/IMP-584.json`, `src/domain/improvements/entries/imp-584.ts`, `src/domain/improvements/prose/imp-584.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-02 — A Landing Merge That Drops Landed Files Fails The Gate
Id:         IMP-585
Why:        Make a landing that silently discards files main already had a failing gate with the paths named, instead of a loss that only shows up days later as files that seem never to have existed.
Changed:    `scripts/verify-merge-integrity.ts`, `scripts/merge-integrity.json`, `docs/agent/MERGE_INTEGRITY.md`, `docs/README.md`, `docs/agent/README.md`, `AGENTS.md`, `package.json`, `.github/workflows/ci.yml`, `scripts/README.md`, `src/app/devHmrClientStub.ts`, `src/app/__tests__/devHmrClientStub.test.ts`, `src/app/README.md`, `src/hooks/workspaceStore/deepLinkRouteNotice.ts`, `src/hooks/__tests__/deepLinkRouteNotice.test.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/hooks/workspaceStore/README.md`, `vite.config.ts`, `docs/agent/BROWSER_GATES_ROOTLESS.md`, `EXTRACTION_INVENTORY.md`, `src/domain/improvements/entries/imp-585.ts`, `src/domain/improvements/prose/imp-585.ts`, `src/domain/improvements/claims/IMP-585.json`
Status:     active

## 2026-12-03 — Repair Workspace Survives A Photo Row With No Timestamp
Id:         IMP-586
Why:        Repair is the button a person presses when their data looks broken. A crash there is the worst possible answer: it neither fixes the gallery nor explains it, and the same click worked for everyone whose photos happened to carry timestamps.
Changed:    `src/domain/dataHealthCheck.ts`, `src/domain/__tests__/healthRepairMissingPhotoTimestamp.test.ts`, `src/domain/improvements/claims/IMP-586.json`, `src/domain/improvements/entries/imp-586.ts`, `src/domain/improvements/prose/imp-586.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-03 — The Full Sweep Drives The Launcher Instead Of Previewing It
Id:         IMP-587
Why:        The owner traced the sweep back to its definition commit and asked why the launcher it was written to call had been reduced to a lint and a dry-run;…
Changed:    `AGENTS.md`, `docs/FULL_SWEEP_SKILL.md`, `prompts/preflight/uni/scripts/preflight-log.mjs`, `prompts/preflight/uni/scripts/sweep-status.mjs`, `prompts/preflight/uni/pf-launcher-uni-plain-words-readme.md`, `src/domain/__tests__/preflightPlan.test.ts`, `src/domain/improvements/entries/imp-587.ts`, `src/domain/improvements/prose/imp-587.ts`, `src/domain/improvements/entries/index.ts`, `src/domain/improvements/rationales.ts`, `src/domain/improvements/claims/IMP-587.json`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — Date Arithmetic Refuses A Non-Finite Day Offset
Id:         IMP-588
Why:        A due date that reads `NaN-NaN-NaN` is not a crash the person can act on — it is a blank in a schedule they are supposed to trust, arriving from a number they never saw.
Changed:    `src/domain/models.ts`, `src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts`, `src/domain/improvements/claims/IMP-588.json`, `src/domain/improvements/entries/imp-588.ts`, `src/domain/improvements/prose/imp-588.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-03 — CSV Import Reads A Lone Dot Triplet As A Decimal And Refuses A Truncated Quote
Id:         IMP-589
Why:        A thousand-fold weight error and a silently truncated row are both invisible in the imported table: the herd looks complete and the numbers look plausible, and only a person who already knows the animal notices.
Changed:    `src/features/csv-importer/csvParser.ts`, `src/engine/codecs/archiveAndCsvUtils.ts`, `src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts`, `src/domain/__tests__/resilienceAndUniversalImport.test.ts`, `src/domain/importers/csvColumnMapper.ts`, `src/domain/importers/importerTypes.ts`, `src/domain/importers/universalPedigreeImporter.ts`, `src/domain/models.ts`, `src/domain/__tests__/csvSelfExportRoundTrip.test.ts`, `src/domain/__tests__/postGitMergeHook.test.ts`, `src/domain/improvements/claims/IMP-589.json`, `src/domain/improvements/entries/imp-589.ts`, `src/domain/improvements/prose/imp-589.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-03 — Cloud Quota Errors Are Quota Phrases And Peer Messages Must Speak A Known Version
Id:         IMP-590
Why:        A permissions problem that reads as "your drive is full" pauses sync and starts deleting old backups, a message from a newer phone gets applied under the old rules, and a mistyped pairing code reports a developer error at the exact moment…
Changed:    `src/domain/cloudAppFolderSync.ts`, `src/engine/primitives/genericSync.ts`, `src/domain/p2pSyncProtocol.ts`, `src/domain/__tests__/cloudHttpQuotaHintNarrowing.test.ts`, `src/domain/__tests__/p2pWireKindAndTokenErrors.test.ts`, `src/domain/improvements/claims/IMP-590.json`, `src/domain/improvements/entries/imp-590.ts`, `src/domain/improvements/prose/imp-590.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-03 — A Calendar Due Date Must Be A Real Day, Not Just YYYY-MM-DD
Id:         IMP-591
Why:        The export says it wrote the chores, the file opens, and the phone calendar simply shows no event for one of them — no error anywhere, so the only way to notice is to remember a chore that never appeared.
Changed:    `src/domain/calendarExport.ts`, `src/domain/__tests__/calendarImpossibleDueDate.test.ts`, `src/domain/improvements/claims/IMP-591.json`, `src/domain/improvements/entries/imp-591.ts`, `src/domain/improvements/prose/imp-591.ts`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`
Status:     active

## 2026-12-03 — The CRM, Photo Gallery, Outbox Merge, Feed Ledger, Backlog, Mileage Panel And Service Worker Are Tested
Id:         IMP-592
Why:        A slice picked by measurement rather than by the request’s premise: the named archive/import worker was already at 100 %, so chasing it would have bought nothing, and the two other named files were down to residues (HerdScreen 93.23 %,…
Changed:    `src/components/__tests__/clientCrmWorkflows.render.test.tsx`, `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx`, `src/components/__tests__/herdScreenResiduals.render.test.tsx`, `src/domain/__tests__/syncOutboxMergeResolution.test.ts`, `src/components/__tests__/feedLedgerWorkflows.render.test.tsx`, `src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx`, `src/components/__tests__/mileageTaxPanelWorkflows.render.test.tsx`, `src/__tests__/serviceWorker.test.ts`, `src/storage/__tests__/webSqliteAdapterResiduals.test.ts`, `docs/plans/handoff-coverage-gaps-6.yaml`, `src/domain/improvements/claims/IMP-592.json`, `src/domain/improvements/entries/imp-592.ts`, `src/domain/improvements/prose/imp-592.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Specialist Panels, Prompts Directory, Native Bridge And File Actions Are Tested
Id:         IMP-593
Why:        A slice picked by dark line count and uncovered branches on the fresh 59323285 report, after excluding the two files another pot or the boot lock owns (App.tsx 147 dark, AnimalEditorModal 140).…
Changed:    `src/native/__tests__/pedigreeBridgePlatformCalls.test.ts`, `src/utils/__tests__/webFileActionsBranches.test.ts`, `src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx`, `src/components/__tests__/carrierTraitComboboxFlows.render.test.tsx`, `src/components/__tests__/facilityPenBoardFlows.render.test.tsx`, `src/components/__tests__/pairingComparisonMatrixFlows.render.test.tsx`, `src/components/__tests__/coatExplorerSandboxFlows.render.test.tsx`, `src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx`, `src/storage/__tests__/webSqliteAdapterResiduals2.test.ts`, `docs/plans/handoff-coverage-gaps-7.yaml`, `src/domain/improvements/claims/IMP-593.json`, `src/domain/improvements/entries/imp-593.ts`, `src/domain/improvements/prose/imp-593.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Herd-Facing Screens Are Tested Through Their Remaining Flows
Id:         IMP-594
Why:        A slice picked by dark line count on the fresh f3898931 report, after excluding the boot-locked App.tsx and the AnimalEditorModal another chat owns.…
Changed:    `src/components/__tests__/pedigreeScreenResiduals.render.test.tsx`, `src/components/__tests__/judgeNotebookScreenFlows.render.test.tsx`, `src/components/__tests__/benchScreenFlows.render.test.tsx`, `src/components/__tests__/speciesMemoScreenFlows.render.test.tsx`, `src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx`, `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`, `src/components/__tests__/breedingScreenResiduals.render.test.tsx`, `docs/plans/handoff-coverage-gaps-8.yaml`, `src/domain/improvements/claims/IMP-594.json`, `src/domain/improvements/entries/imp-594.ts`, `src/domain/improvements/prose/imp-594.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — A Calendar Can Be Read Back In, Matched By Species Code, And Reviewed Before Anything Is Written
Id:         IMP-595
Why:        The owner cannot fetch a Google key until the evening, so asked for the rest to be built now: assign a two-to-three letter code per species from the species page, read the calendar in, match what can be matched, and "maybe a modal is the…
Changed:    `src/domain/calendarImportSettings.ts`, `src/domain/calendarImportMatching.ts`, `src/domain/calendarImportSample.ts`, `src/features/ics-calendar/icsReader.ts`, `src/components/CalendarImportModal.tsx`, `src/components/SettingsAndSyncScreen.tsx`, `src/domain/models.ts`, `src/domain/workspaceBackupParsing.ts`, `src/storage/sqliteRowWriters.ts`, `src/storage/sqliteRowMappers.ts`, `src/domain/__tests__/calendarImportSettings.test.ts`, `src/domain/__tests__/calendarImportMatching.test.ts`, `src/features/ics-calendar/__tests__/icsReader.test.ts`, `src/components/__tests__/calendarImportModal.render.test.tsx`, `docs/plans/handoff-calendar-import.yaml`, `src/domain/improvements/claims/IMP-595.json`, `src/domain/improvements/entries/imp-595.ts`, `src/domain/improvements/prose/imp-595.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Developer Console Is A Composition Shell Over Named Panels
Id:         IMP-596
Why:        The decomposition row listed DevelopmentScreen as the next 2,000+ component, and it was the only one whose regions were already separated by comments rather than entangled state: four workspaces behind a tab switcher, a header, a telemetry…
Changed:    `src/components/DevelopmentScreen.tsx`, `src/components/development/DevelopmentHeader.tsx`, `src/components/development/HostTelemetryStrip.tsx`, `src/components/development/CapabilityMatrix.tsx`, `src/components/development/ConsoleWorkspaceTabs.tsx`, `src/components/development/StorageWorkspace.tsx`, `src/components/development/RuntimeSyncWorkspace.tsx`, `src/components/development/LogsSupportWorkspace.tsx`, `src/components/development/MaintenanceWorkspace.tsx`, `src/components/development/developmentTypes.ts`, `src/components/development/runtimeBrowserMatrix.ts`, `src/components/__tests__/developmentPanels.render.test.tsx`, `src/components/__tests__/runtimeBrowserMatrix.test.ts`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-596.json`, `src/domain/improvements/entries/imp-596.ts`, `src/domain/improvements/prose/imp-596.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Settings And Sync Screen Is A Composition Shell Over Named Panels
Id:         IMP-597
Why:        The decomposition row listed SettingsAndSyncScreen as the largest remaining component at ~3,042 lines, and it was the one screen whose sections were already delimited by comments and a `subunitOpen` map: an overview plus six named subunits…
Changed:    `src/components/SettingsAndSyncScreen.tsx`, `src/components/settings-sync/SettingsOverviewPanel.tsx`, `src/components/settings-sync/IdentitySection.tsx`, `src/components/settings-sync/SpeciesStandardsSection.tsx`, `src/components/settings-sync/StorageMemorySection.tsx`, `src/components/settings-sync/AppearanceSection.tsx`, `src/components/settings-sync/CalendarSection.tsx`, `src/components/settings-sync/BackupInstallShortcutsSection.tsx`, `src/components/settings-sync/settingsSyncTypes.tsx`, `src/components/settings-sync/useSettingsSyncBindings.tsx`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-597.json`, `src/domain/improvements/entries/imp-597.ts`, `src/domain/improvements/prose/imp-597.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Data Pipeline Is Tested From Import To Backup
Id:         IMP-598
Why:        A slice picked by dark line count on the fresh 52423227 report, after excluding the boot-locked App.tsx, the AnimalEditorModal another chat owns, and the screens `handoff-component-decomposition` is splitting in flight…
Changed:    `src/domain/__tests__/universalPedigreeImporterFlows.test.ts`, `src/engine/__tests__/archiveAndCsvUtilsBranches.test.ts`, `src/hooks/__tests__/useBreedingResiduals.test.ts`, `src/storage/__tests__/localSyncChannelsBranches.test.ts`, `src/engine/__tests__/platformBridgeBranches.test.ts`, `src/storage/__tests__/vetDocsFolderBranches.test.ts`, `src/storage/__tests__/crashLoggerBranches.test.ts`, `src/domain/__tests__/backupArchiveBranches.test.ts`, `docs/plans/handoff-coverage-gaps-9.yaml`, `src/domain/improvements/claims/IMP-598.json`, `src/domain/improvements/entries/imp-598.ts`, `src/domain/improvements/prose/imp-598.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Shell, Share Inbox, Vault Reader And LAN Pairing Bound What They Accept
Id:         IMP-599
Why:        The previous security runs had read the native bridge, the Markdown renderer and the P2P codec, and left one finding open because it needed a product decision.…
Changed:    `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt`, `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt`, `src/domain/shareTargetIntake.ts`, `src/sw.ts`, `src/features/backup-vault/portableVault.ts`, `src/features/backup-vault/__tests__/portableVaultCaps.test.ts`, `src/domain/p2pSyncProtocol.ts`, `src/components/SchedulerGantt.tsx`, `src/domain/__tests__/p2pPairingSas.test.ts`, `src/components/__tests__/schedulerGanttLan.render.test.tsx`, `src/domain/__tests__/shareTargetIntake.test.ts`, `src/__tests__/serviceWorker.test.ts`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `docs/plans/handoff-security-followup.yaml`, `prompts/preflight/uni/reports/security-audit-deep.md`, `src/domain/improvements/claims/IMP-599.json`, `src/domain/improvements/entries/imp-599.ts`, `src/domain/improvements/prose/imp-599.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Pre-Merge Check Refuses A Tree Whose Committed Renders Are Stale
Id:         IMP-600
Why:        A chat merges `main`, sees every check pass, pushes, and the next chat opens to a red tip it did not cause — the failure looks like the merge broke it, so every chat after it pays a repair run and the ledger records the repair under the…
Changed:    `scripts/pre-merge-check.ts`, `scripts/post-git-merge.sh`, `src/domain/__tests__/postGitMergeHook.test.ts`, `src/domain/improvements/claims/IMP-600.json`, `src/domain/improvements/entries/imp-599.ts`, `src/domain/improvements/prose/imp-599.ts`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — The Client CRM Screen Is A Composition Shell Over Named Panels
Id:         IMP-601
Why:        The decomposition row listed ClientCrmScreen as the largest remaining component at 2,669 lines. Its regions were already delimited by comments and by a tab switch, its dialogs each had their own boolean and lock, and every handler stayed…
Changed:    `src/components/ClientCrmScreen.tsx`, `src/components/client-crm/ClientCrmHeader.tsx`, `src/components/client-crm/CrmWorkspace.tsx`, `src/components/client-crm/ReservationsTab.tsx`, `src/components/client-crm/WaitlistTab.tsx`, `src/components/client-crm/ClientsTab.tsx`, `src/components/client-crm/ClientFormDialog.tsx`, `src/components/client-crm/WaitlistFormDialog.tsx`, `src/components/client-crm/ReservationFormDialog.tsx`, `src/components/client-crm/PaymentDialog.tsx`, `src/components/client-crm/CompleteSaleDialog.tsx`, `src/components/client-crm/crmSelectors.ts`, `src/components/client-crm/crmTypes.ts`, `src/domain/improvements/claims/IMP-601.json`, `src/domain/improvements/entries/imp-601.ts`, `src/domain/improvements/prose/imp-601.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — A Plan Claim Is Traced To Its Branch Or Refused By Name
Id:         IMP-602
Why:        Two chats claim the same plan, or a chat claims one under a label that is not its own, and the gate that was written to stop that quietly agreed — so the next landing collided with work already in flight, and the repair landed under the…
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `src/domain/improvements/claims/IMP-602.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — Clearing A Species Calendar Code Reaches The Stored Spelling
Id:         IMP-603
Why:        A keeper who restores an old backup cannot clear or change a species calendar code: the field looks empty or changed, the save reports success, and the importer keeps matching the code the keeper just removed.
Changed:    `src/domain/calendarImportSettings.ts`, `src/domain/__tests__/calendarImportSettings.test.ts`, `src/domain/improvements/claims/IMP-603.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — A Chat-Shaped Claim Label Is Traced To Its Branch Whatever Kind Says
Id:         IMP-604
Why:        A chat that wants a plan without being traced to its branch simply omits one optional field, and the gate agrees — so the hold that was supposed to map to exactly one branch maps to none, and the next collision is unexplained.
Changed:    `src/domain/planClaims.ts`, `src/domain/__tests__/planClaims.test.ts`, `src/domain/improvements/claims/IMP-604.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — The Pipeline Refusals And The Persistence Layer Are Tested
Id:         IMP-605
Why:        A slice picked by dark line count on the fresh 5976cc60 report, after excluding the boot-locked App.tsx (147), AnimalEditorModal (140) which another chat is decomposing, and the screens `handoff-component-decomposition` still lists…
Changed:    `src/domain/__tests__/universalPedigreeImporterResiduals.test.ts`, `src/domain/__tests__/universalPedigreeImporterLifecycleColumns.test.ts`, `src/engine/__tests__/archiveAndCsvUtilsRefusals.test.ts`, `src/domain/__tests__/backupArchiveGuards.test.ts`, `src/storage/__tests__/crashLoggerCorruptState.test.ts`, `src/storage/__tests__/crashLoggerPressure.test.ts`, `src/storage/__tests__/localSyncChannelsResiduals.test.ts`, `src/storage/__tests__/localSyncChannelsFolderPush.test.ts`, `src/engine/storage/__tests__/sqliteWasmStorageAdapterBranches.test.ts`, `src/utils/__tests__/canvasUtilsBranches.test.ts`, `src/utils/__tests__/useVirtualWindowBranches.test.ts`, `docs/plans/handoff-coverage-gaps-10.yaml`, `src/domain/improvements/claims/IMP-605.json`, `src/domain/improvements/entries/imp-605.ts`, `src/domain/improvements/prose/imp-605.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Feed Ledger Screen Is A Composition Shell Over Named Panels
Id:         IMP-606
Why:        The decomposition row listed FeedLedgerScreen as the largest remaining surface with its sections already delimited by comments and its tab guards, so splitting at those seams was the same shape as the console, settings, hub and judge…
Changed:    `src/components/FeedLedgerScreen.tsx`, `src/components/feed-ledger/FeedLedgerHeader.tsx`, `src/components/feed-ledger/FeedLedgerInventoryTab.tsx`, `src/components/feed-ledger/FeedLedgerAllocationsTab.tsx`, `src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx`, `src/components/feed-ledger/FeedLedgerBatchModal.tsx`, `src/components/feed-ledger/FeedLedgerTagPhotoLightbox.tsx`, `src/components/feed-ledger/feedLedgerTypes.ts`, `src/components/feed-ledger/useFeedLedgerBindings.tsx`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-606.json`, `src/domain/improvements/entries/imp-602.ts`, `src/domain/improvements/prose/imp-602.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Pedigree Screen Is A Composition Shell Over Named Chart Panels
Id:         IMP-607
Why:        The decomposition row listed PedigreeScreen as one of the last 2,000-line screens, and it was already delimited by comment-headed regions: controls, canvas, breadcrumb, offspring, founder analytics and the two modals.…
Changed:    `src/components/PedigreeScreen.tsx`, `src/components/pedigree/pedigreeTypes.ts`, `src/components/pedigree/usePedigreeScreenBindings.tsx`, `src/components/pedigree/PedigreeControlsPanel.tsx`, `src/components/pedigree/PedigreeCanvas.tsx`, `src/components/pedigree/PedigreeBreadcrumb.tsx`, `src/components/pedigree/PedigreeOffspringStrip.tsx`, `src/components/pedigree/PedigreeFounderAnalytics.tsx`, `src/components/pedigree/PedigreeLinkParentDialog.tsx`, `src/components/pedigree/BlankTemplatePrintPreview.tsx`, `src/components/pedigree/PedigreeEmptyState.tsx`, `src/components/README.md`, `src/domain/improvements/claims/IMP-607.json`, `src/domain/improvements/entries/imp-602.ts`, `src/domain/improvements/prose/imp-602.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Breeding Screen Is A Composition Shell Over Named Panels
Id:         IMP-608
Why:        BreedingScreen was the second-largest remaining component in the decomposition row at 2,391 lines, and its markup was already split into five comment-delimited regions — the pairing logger, the genetics column, the sandbox panels, the…
Changed:    `src/components/breeding/PairingLoggerSection.tsx`, `src/components/breeding/GeneticsBreakdownSection.tsx`, `src/components/breeding/BreedingLabsPanels.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/breeding/LitterOutcomeModal.tsx`, `src/components/breeding/useBreedingBindings.tsx`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-608.json`, `src/domain/improvements/entries/imp-602.ts`, `src/domain/improvements/prose/imp-602.ts`
Status:     active

## 2026-12-03 — The External Importer Panel Is A Composition Shell Over Named Sections
Id:         IMP-609
Why:        ExternalImporterPanel was the largest remaining panel in the decomposition row at 2,243 lines and already had comment-delimited regions for the staging tray, the preview, the column mapper, the conflict resolver and the diagnostics…
Changed:    `src/components/external-importer/ExternalImporterHeader.tsx`, `src/components/external-importer/PlatformSpeciesSelector.tsx`, `src/components/external-importer/ArchiveStagingSection.tsx`, `src/components/external-importer/ImportPreviewSection.tsx`, `src/components/external-importer/ImportMappingSection.tsx`, `src/components/external-importer/ImportReviewSection.tsx`, `src/components/external-importer/ImportCommitSection.tsx`, `src/components/external-importer/useExternalImporterBindings.tsx`, `src/components/external-importer/externalImporterTypes.ts`, `docs/plans/handoff-component-decomposition.yaml`, `src/domain/improvements/claims/IMP-609.json`, `src/domain/improvements/entries/imp-609.ts`, `src/domain/improvements/prose/imp-609.ts`
Status:     active

## 2026-12-03 — The Crash Log & Support Panel Is A Composition Shell Over Named Cards
Id:         IMP-610
Why:        The decomposition row listed the diagnostics panel as the last 2,000-line surface outside the screens, and it was already delimited by comment-headed regions: metrics, storage truth, retention, export, log viewer, pruner, health, recovery…
Changed:    `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/diagnostics/diagnosticsTypes.ts`, `src/components/diagnostics/useDiagnosticsBindings.ts`, `src/components/diagnostics/DiagnosticsMetricsCard.tsx`, `src/components/diagnostics/DiagnosticsStorageCard.tsx`, `src/components/diagnostics/DiagnosticsRetentionCard.tsx`, `src/components/diagnostics/DiagnosticsSupportExportCard.tsx`, `src/components/diagnostics/DiagnosticsLogViewer.tsx`, `src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx`, `src/components/diagnostics/DiagnosticsDatabaseHealthCard.tsx`, `src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx`, `src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx`, `src/components/README.md`, `src/domain/improvements/claims/IMP-610.json`, `src/domain/improvements/entries/imp-610.ts`, `src/domain/improvements/prose/imp-610.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — The Print Preview Is A Composition Shell Over Named Export Panels
Id:         IMP-611
Why:        The decomposition row listed PrintPreviewModal as a 1,936-line component that every printable export passes through, and it was already delimited by comment-headed regions: toolbar, three option bars, notices and the stage.…
Changed:    `src/components/PrintPreviewModal.tsx`, `src/components/print-preview/printPreviewTypes.tsx`, `src/components/print-preview/PreviewToolbar.tsx`, `src/components/print-preview/PedigreeStylePanel.tsx`, `src/components/print-preview/BinderOptionsPanel.tsx`, `src/components/print-preview/BatchPrintPanel.tsx`, `src/components/print-preview/PreviewNotices.tsx`, `src/components/print-preview/PreviewStage.tsx`, `src/components/README.md`, `src/domain/improvements/claims/IMP-611.json`, `src/domain/improvements/entries/imp-611.ts`, `src/domain/improvements/prose/imp-611.ts`, `IMPROVEMENTS.md`
Status:     active

## 2026-12-03 — Saving A Species Calendar Code Another Species Owns Keeps The Code It Had
Id:         IMP-612
Why:        A keeper tries a code on a second species, the page says it is taken, and their species loses the code it had — a silent setting loss with no error and no undo beyond re-typing the old code from memory.
Changed:    `src/domain/calendarImportSettings.ts`, `src/domain/__tests__/calendarImportSettings.test.ts`, `src/domain/improvements/claims/IMP-612.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — The Merge-Integrity Arm That Catches A Reverted Fix Is Now Tested
Id:         IMP-613
Why:        A repair lands, a later merge quietly brings back the old file, and nobody notices until a keeper hits the bug again — the gate that exists for this must be provable, not merely present.
Changed:    `scripts/lib/merge-integrity.ts`, `scripts/verify-merge-integrity.ts`, `src/domain/__tests__/mergeIntegrityAudit.test.ts`, `src/domain/improvements/claims/IMP-613.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — The Merge Audit Names A Ref It Cannot Read Instead Of Passing
Id:         IMP-614
Why:        A gate that answers "clean" when it audited nothing is worse than a red gate: it teaches the next run to trust a silence it never earned.
Changed:    `scripts/lib/merge-integrity.ts`, `src/domain/__tests__/mergeIntegrityAudit.test.ts`, `src/domain/improvements/claims/IMP-614.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — A Missing Merge-Audit Cutoff Is A Failure, Not A Skip
Id:         IMP-615
Why:        A settings mistake must not look like a clean history: otherwise the run that thinks it proved main proved nothing, and the loss it was meant to catch stays invisible.
Changed:    `scripts/lib/merge-integrity.ts`, `src/domain/__tests__/mergeIntegrityAudit.test.ts`, `src/domain/improvements/claims/IMP-615.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — An Older Ref Does Not Make Every Merge-Audit Exemption Stale
Id:         IMP-616
Why:        A guard that answers a question you did not ask, with advice that removes the guard, is more dangerous than one that says it cannot answer.
Changed:    `scripts/lib/merge-integrity.ts`, `src/domain/__tests__/mergeIntegrityAudit.test.ts`, `src/domain/improvements/claims/IMP-616.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — A Non-ASCII Filename No Longer Hides Its Own Reverted Fix
Id:         IMP-617
Why:        A guard that cannot see a file because of how its name is spelled is worse than no guard: it reports a clean history it never actually read.
Changed:    `scripts/lib/merge-integrity.ts`, `src/domain/__tests__/mergeIntegrityAudit.test.ts`, `src/domain/improvements/claims/IMP-617.json`, `IMPROVEMENTS.md`, `KNOWLEDGE_BASE.md`
Status:     active

## 2026-12-03 — The Freebuff Page Stops Contradicting The Ruleset And Drops No Handoff Status
Id:         IMP-618
Why:        Freebuff got its own platform rule file beside the three binding documents. It had to add the runner's rules, not replace them — and two lines had quietly drifted into contradicting the ruleset and dropping the handoff status line, which…
Changed:    `FREEBUFF.md`, `docs/agent/AGENT_READING_MAP.md`, `src/domain/improvements/claims/IMP-618.json`, `src/domain/improvements/entries/imp-618.ts`, `src/domain/improvements/prose/imp-618.ts`, `src/domain/improvements/rationales.ts`
Rejected:   Copying the whole Startup Check from `GEMINI.md` would have added a second long rule block to a 9.9 KB carrier and still left the route accounting short; only the missing clauses moved.
Status:     active

## 2026-12-04 — Partitioned Vitest Projects, Compact Fixtures, and Direct tsx Cut verify:coverage Time
Id:         IMP-619
Why:        Make `npm run verify:coverage` substantially faster on both local 2-core VMs and 4-core CI runners without skipping tests, narrowing coverage, lowering thresholds, or loosening isolation for stateful suites.
Changed:    `vitest.config.ts`, `src/domain/__tests__/testFixtures.ts`, `src/components/__tests__/support/hubFixture.tsx`, `src/domain/__tests__/gateScriptsFailClosed.test.ts`, `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx`, `src/components/__tests__/herdRegistry.render.test.tsx`, `src/domain/improvements/claims/IMP-619.json`, `src/domain/improvements/entries/imp-619.ts`, `src/domain/improvements/prose/imp-619.ts`, `src/domain/improvements/rationales.ts`
Rejected:   Flat --no-isolate leaked module state across 81 tests and respawned jsdom/node workers, --pool=threads broke timezone mutation in date-parsing tests, and --pool=vmForks slowed React/jsdom suites.
Status:     active

## 2026-12-04 — Move The Declared Runtime Major From Node 26 To Node 24
Id:         IMP-620
Why:        Make the runtime this tree declares, CI installs and the local runner actually has the same major (Node 24) instead of asking every Workspace run to unpack Node 26.
Changed:    `.nvmrc`, `package.json`, `package-lock.json`, `AGENTS.md`, `KNOWLEDGE_BASE.md`, `docs/WORKFLOW_DEPLOYMENT.md`, `docs/knowledge/06-platform-build-release.md`, `docs/knowledge/07-engineering-system.md`, `docs/knowledge/09-evaluation-and-review.md`, `docs/agent/MERGE_INTEGRITY.md`, `docs/agent/FULL_SWEEP_PHASES.md`, `src/domain/improvements/entries/imp-235.ts`, `src/domain/improvements/claims/IMP-620.json`, `src/domain/improvements/entries/imp-620.ts`, `src/domain/improvements/prose/imp-620.ts`, `src/domain/improvements/rationales.ts`
Rejected:   Leaving `@types/node` at ^26 while declaring Node 24 was rejected: the typings would keep offering Node 26 APIs the declared runtime does not have, and `verify:sweep-hygiene` only compares `.nvmrc` with `engines.node`, so the types are the one place a stale major would have gone unnoticed.
Status:     active

## 2026-12-04 — Generated Platform Rule Carriers, 24 KB AGENTS.md Cap, and Extracted Playbooks
Id:         IMP-621
Why:        Eliminate silent rule truncation on Antigravity (24,000 B) and Freebuff/Codex (32 KiB) and stop duplicating core rules across 10 hand-maintained carrier files by making platform carriers generated and merge-safe.
Changed:    `AGENTS.md`, `GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `.roo/rules/project.md`, `.gitattributes`, `package.json`, `docs/README.md`, `docs/RECEIPTS_SKILL.md`, `docs/agent/README.md`, `docs/agent/AGENT_READING_MAP.md`, `docs/agent/FULL_SWEEP_RUNBOOK.md`, `docs/agent/AI_STUDIO_FAST_BOOT.md`, `docs/agent/RULE_DETAILS.md`, `docs/agent/CORE_DIGEST.md`, `docs/agent/platforms/freebuff.md`, `docs/agent/platforms/gemini.md`, `docs/agent/platforms/claude.md`, `docs/agent/platforms/copilot.md`, `docs/agent/platforms/cursor.md`, `docs/agent/platforms/windsurf.md`, `docs/agent/platforms/cline.md`, `docs/agent/platforms/roo.md`, `scripts/README.md`, `scripts/regen-agent-config.ts`, `scripts/verify-agent-config.ts`, `scripts/verify-sweep-parity.ts`, `scripts/agent-rules.ts`, `scripts/merge-integrity.json`, `scripts/post-git-merge.sh`, `scripts/pre-merge-check.ts`, `src/domain/__tests__/postGitMergeHook.test.ts`, `src/domain/__tests__/regenAgentConfig.test.ts`, `src/domain/improvements/claims/IMP-621.json`, `src/domain/improvements/entries/imp-621.ts`, `src/domain/improvements/prose/imp-621.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-12-04 — Single-Writer queue-* GitHub Actions Merge Train, Parallel Pre-Merge Gates, and Auto-Claim
Id:         IMP-622
Why:        Eliminate multi-agent landing collisions, O(N^2) retry loops, and merge data loss by making one deterministic GitHub Actions workflow (`land-queue.yml`) the sole writer to `main`.
Changed:    `scripts/pre-merge-check.ts`, `scripts/registry-entries.ts`, `scripts/merge-train.ts`, `.github/workflows/land-queue.yml`, `scripts/land.ts`, `src/domain/__tests__/mergeTrain.test.ts`, `AGENTS.md`, `docs/agent/LANDING_WINDOW.md`, `docs/agent/AGENT_READING_MAP.md`, `src/domain/improvements/claims/IMP-622.json`, `src/domain/improvements/entries/imp-622.ts`, `src/domain/improvements/prose/imp-622.ts`, `src/domain/improvements/rationales.ts`
Status:     active

## 2026-12-04 — Decision ledger: a build-excluded decisions.json with npm run verify:decisions
Id:         IMP-623
Why:        Decisions that agents must obey were scattered across carriers and prose ADRs, where a gate could not notice when the code stopped matching the decision.…
Changed:    `docs/decisions/decisions.json`, `scripts/verify-decisions.ts`, `src/domain/__tests__/verifyDecisions.test.ts`, `src/domain/bootEntryLocks.ts`, `src/domain/improvementRegistry.ts`, `src/domain/__tests__/modularLayerArchitecture.test.ts`, `scripts/relock-boot.ts`, `scripts/merge-train.ts`, `package.json`, `AGENTS.md`, `docs/agent/CORE_DIGEST.md`, `docs/README.md`, `src/domain/README.md`
Status:     active
