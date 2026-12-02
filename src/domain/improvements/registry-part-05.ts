/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last and largest part of the list of fixes, holding the later entries.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The entries that have not yet been retired into `entries/imp-NNN.ts`; the per-file modules
 * are the destination, and this part shrinks as each batch moves.
 *
 * Split out of `improvementRegistry.ts` so the registry stays reviewable as it grows. The public
 * surface (`IMPROVEMENTS_REGISTRY`, invariant evaluation, markdown/JSON export) still lives in
 * `src/domain/improvementRegistry.ts` and is unchanged.
 */

import type { ImprovementEntry } from './types';

export const REGISTRY_PART_05: ImprovementEntry[] = [










  {
    id: 'IMP-233',
    title: 'Rename the Application-State Model Cluster to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/domain/models.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/inputSanitization.ts',
      'src/storage/sqliteRowMappers.ts',
      'src/storage/sqliteRowWriters.ts',
      'src/storage/opfsStorage.ts',
      'src/components/HomeSpeciesScreen.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ['export interface WorkspaceSettings', 'export interface WorkspaceSnapshot', 'export interface WorkspaceTask'],
        forbiddenSubstrings: ['export interface BarnSettings', 'export interface BarnDatabaseSnapshot', 'export interface BarnTask'],
        rationale:
          'These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.',
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['rawSettings.workspaceName || rawSettings.warrenName', "typeof rawSettings.workspaceNameOnboarded === 'boolean'"],
        rationale:
          'A backup written before the rename carries the old keys; without the fallback the stored name silently reverts to the default on import.',
      },
      {
        filePath: 'src/domain/syncOutbox.ts',
        requiredSubstrings: ["const fieldName = op.field_name;", 'settings as unknown as Record<string, unknown>'],
        rationale:
          'A device still on the old build sends the old field names, which must land on the current property rather than create a key the store never reads.',
      },
      {
        filePath: 'src/storage/sqliteRowMappers.ts',
        requiredSubstrings: ['String(sRow.workspace_name)', 'extraSettings.workspaceNameOnboarded'],
        rationale:
          'The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.',
      },
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: ['snapSettings?.workspaceName', 'parsed.workspaceName', 'JSON.stringify(next)'],
        rationale:
          'The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in both directions.',
      },
    ],
  },
  {
    id: 'IMP-234',
    title: 'Rename the State Hook and Its Slices to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/README.md',
      'src/hooks/__tests__/storeContract.test.ts',
      'src/hooks/__tests__/storeContract.keys.json',
      'src/hooks/__tests__/workspaceStoreIntegration.test.tsx',
      'docs/contracts/store-contract.md',
      'src/domain/improvements/registry-part-05.ts',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['export function useWorkspaceStore(', 'export type WorkspaceStore ='],
        forbiddenSubstrings: ['useBarnStore', 'from \'./barnStore/'],
        rationale:
          'Consumers type against the exported store shape and the folder path; a leftover old import or type name re-splits the surface the contract snapshot protects.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.test.ts',
        requiredSubstrings: ['useWorkspaceStore.ts', 'storeContract.keys.json'],
        rationale:
          'The gate parses the hook literal by path; if the path and the snapshot drift apart the gate silently compares two empty sets and stops protecting the 200 keys.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.keys.json',
        requiredSubstrings: ['"updateSettings"', '"activeSpeciesData"'],
        rationale:
          'The snapshot is the consumer-facing half of the contract; renaming the file must never edit this content.',
      },
    ],
  },
  {
    id: 'IMP-235',
    title: 'One Node.js Version: `.nvmrc` Feeds Every Workflow',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      '.nvmrc',
      'package.json',
      '.github/workflows/ci.yml',
      '.github/workflows/preflight.yml',
      '.github/workflows/release.yml',
      '.github/workflows/build-android-apk.yml',
      '.github/workflows/security-audit.yml',
      '.github/workflows/reusable-build.yml',
      '.github/workflows/reusable-android-apk.yml',
      '.github/workflows/reusable-release.yml',
    ],
    invariants: [
      {
        filePath: '.nvmrc',
        requiredSubstrings: ['26'],
        forbiddenSubstrings: ['22'],
        rationale:
          'The single declaration of the Node.js major every workflow, editor and local shell resolves; it has to match the `@types/node` major the app compiles against.',
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['node-version-file: .nvmrc'],
        forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
        rationale:
          'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
      },
      {
        filePath: '.github/workflows/preflight.yml',
        requiredSubstrings: ['node-version-file: .nvmrc'],
        forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
        rationale:
          'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
      },
      {
        filePath: '.github/workflows/release.yml',
        requiredSubstrings: ['node-version-file: .nvmrc'],
        forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
        rationale:
          'The release build must run on the same major the app is compiled and tested against, and that major lives in `.nvmrc`.',
      },
      {
        filePath: '.github/workflows/build-android-apk.yml',
        requiredSubstrings: ['node-version-file: .nvmrc'],
        forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
        rationale:
          'The APK ships the bundle this job builds; a different Node major here is a different bundle from the one CI verified.',
      },
      {
        filePath: '.github/workflows/security-audit.yml',
        requiredSubstrings: ['node-version-file: .nvmrc'],
        forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
        rationale:
          'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
      },
      {
        filePath: '.github/workflows/reusable-build.yml',
        requiredSubstrings: ['node-version-file:', 'default: ".nvmrc"'],
        forbiddenSubstrings: ['node-version:', 'default: "22"'],
        rationale:
          'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
      },
      {
        filePath: '.github/workflows/reusable-android-apk.yml',
        requiredSubstrings: ['node-version-file:', 'default: ".nvmrc"'],
        forbiddenSubstrings: ['node-version:', 'default: "22"'],
        rationale:
          'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
      },
      {
        filePath: '.github/workflows/reusable-release.yml',
        requiredSubstrings: ['node-version-file:', 'default: ".nvmrc"'],
        forbiddenSubstrings: ['node-version:', 'default: "22"'],
        rationale:
          'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
      },
    ],
  },
  {
    id: 'IMP-236',
    title: 'Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/healthReferencePanel.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the health reference suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/healthReferencePanel.deep.render.test.tsx',
        requiredSubstrings: ['readVetPdfFromHandle', 'capped at 250 files', 'Open PDF File(s)'],
        rationale:
          'The PDF read path, the scan cap and the direct-file picker are the three surfaces that touch a user device outside the app database; losing their tests would leave copy and delete paths unguarded.',
      },
    ],
  },
  {
    id: 'IMP-237',
    title: 'Point the Architecture Docs at the Current Type and Adapter Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: ['ARCHITECTURE.md', 'EXTRACTION_INVENTORY.md'],
    invariants: [
      {
        filePath: 'ARCHITECTURE.md',
        requiredSubstrings: ['`models.ts`: Canonical entities (`WorkspaceSettings`', 'Defines the `StorageAdapter` contract'],
        forbiddenSubstrings: ['BarnStorageAdapter', 'BarnSettings'],
        rationale:
          'These two lines are the first description of the domain models and the storage contract a contributor reads; a stale or invented type name sends them looking for a symbol that is not in the tree.',
      },
      {
        filePath: 'EXTRACTION_INVENTORY.md',
        requiredSubstrings: ['Alpha 2 `StorageAdapter` contract', '`WorkspaceSnapshot`'],
        forbiddenSubstrings: ['BarnStorageAdapter', 'BarnDatabaseSnapshot'],
        rationale:
          'The inventory is the extraction map; a contract name that does not exist makes the extraction read as if the storage boundary were already branded.',
      },
    ],
  },
  {
    id: 'IMP-238',
    title: 'Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/domain/importers/herdBossImporter.ts',
      'src/domain/__tests__/herdBossPhotoStaging.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/__tests__/herdBossPhotoStaging.test.ts',
        requiredSubstrings: [
          'exports/PD1/front.jpg',
          'exports/TP2/front.jpg',
          'deferredMediaSampleNames',
          'companion HerdBoss Photos .ZIP',
        ],
        rationale:
          'The two folder paths are the regression for the shared-photo defect; the deferred-sample list and the missing-archive warning are the counters that stop a lost photo from being silent.',
      },
      {
        filePath: 'src/domain/importers/herdBossImporter.ts',
        requiredSubstrings: ['claimedByOtherAnimal'],
        rationale:
          'Removing this guard silently restores one image being staged onto two animals as their primary photo, which no other test notices.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/domain/**': { statements:",
          'thresholds: {',
        ],
        rationale:
          'The domain floors this slice raised, and the global floors it measured against, pinned once in the newest entry so a later ratchet edits one place; older entries carry shape tokens.',
      },
    ],
  },
  {
    id: 'IMP-239',
    title: 'Cover HerdBoss Re-Import Merges and the Breeder Vocabulary',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/domain/__tests__/herdBossMergePreview.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/__tests__/herdBossMergePreview.test.ts',
        requiredSubstrings: [
          "'Tag / Tattoo'",
          'weightGrams',
          'Original HerdBoss photo files (7)',
          'Recorded sex/status in HerdBoss: wether',
        ],
        rationale:
          'These four strings are the merge match, the contradiction naming, the photo note and the castration note; without them a re-import can duplicate or overwrite a breeder record silently.',
      },
    ],
  },
  {
    id: 'IMP-240',
    title: 'Cover the Species Schedule Editor, Milestone Rules and Breed Overrides',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/speciesEditorModal.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the species editor suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/speciesEditorModal.deep.render.test.tsx',
        requiredSubstrings: ['Save Breed Override', 'Remove Empty Species', 'Confirm Remove Horse'],
        rationale:
          'The breed-override save, the empty-species removal gate and the confirmed delete are the three writes that change schedules or remove a species; a renamed button should fail the suite rather than let those paths go unexercised.',
      },
    ],
  },
  {
    id: 'IMP-241',
    title: 'Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/storage/sqliteSchema.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/storage/sqliteRowMappers.ts',
      'src/storage/sqliteRowWriters.ts',
      'src/storage/sqliteSnapshotReaders.ts',
      'src/storage/__tests__/schemaMigrations.test.ts',
      'src/storage/__tests__/postImportHardening.test.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/models.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/sqliteSchema.ts',
        requiredSubstrings: ['CREATE TABLE IF NOT EXISTS workspace_settings (', 'CREATE TABLE IF NOT EXISTS workspace_tasks (', 'workspace_name TEXT NOT NULL'],
        forbiddenSubstrings: ['CREATE TABLE IF NOT EXISTS barn_settings', 'CREATE TABLE IF NOT EXISTS barn_tasks'],
        rationale:
          'This DDL is shared with the native SQLite adapters; a legacy table name reappearing here would create an empty table beside the renamed one and silently empty a herd.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['SQLITE_SCHEMA_VERSION = 10', "renameLegacyTable('barn_settings', 'workspace_settings')", 'tableColumnsCache.clear()', "UPDATE workspace_settings SET id = 'workspace_settings'"],
        rationale:
          'The rename must run before the DDL, must be existence-guarded so a second boot is a no-op, and must invalidate the column cache or the ALTER pass re-adds a column that already exists.',
      },
      {
        filePath: 'src/storage/__tests__/schemaMigrations.test.ts',
        requiredSubstrings: ['ALTER TABLE workspace_settings RENAME TO barn_settings', 'toBe(10)'],
        rationale:
          'The matrix is the only proof that a pre-rename database survives; if the fixtures stop being built with the old names the rename path is never exercised again.',
      },
    ],
  },
  {
    id: 'IMP-242',
    title: 'Cover the Workspace Store Pedigree Neighborhood Load',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx',
        requiredSubstrings: ['queryPedigreeNeighborhood', "['E', 'F']", 'clamps the requested depth to eight'],
        rationale:
          'The adapter delegation, the offloaded-parent hydration and the depth clamp are the three ways this loader can show the wrong pedigree; removing any of them is silent.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: this slice established that the hooks area carries its own floor, and the newest entry that raises it owns the value. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-243',
    title: 'Exclude the Diagnostics Ledger From the Precache and Cache It on First Use',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: ['vite.config.ts', 'src/sw.ts', 'scripts/chunk-budget.json', 'IMPROVEMENTS.md'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['globIgnores', "'**/improvement-registry-*.js'", "'**/rationales-*.js'"],
        rationale:
          'The exclusion is the saving; dropping either pattern puts ~700 KiB of ledger prose back into every install.',
      },
      {
        filePath: 'src/sw.ts',
        requiredSubstrings: ['diagnostics-chunks', 'CacheFirst'],
        rationale:
          'Without the runtime route the excluded chunks would be uncacheable, so the panel would need a network on every open rather than only the first.',
      },
    ],
  },
  {
    id: 'IMP-244',
    title: 'Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
        requiredSubstrings: [
          'pedigree-vault-archive',
          'Folder permission was not granted.',
          "skippedReason: 'permission_required'",
          'Could not sync vault backups',
        ],
        rationale:
          'These are the four outcomes a breeder acts on — where backups land, a refused permission, a folder needing re-authorization and a failing flush; removing any leaves a false belief that backups were copied.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-245',
    title: 'Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/developmentScreen.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the developer console suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/developmentScreen.deep.render.test.tsx',
        requiredSubstrings: ['Run Export Canary Probe', 'Arm Destructive Controls', 'Record Validated Event'],
        rationale:
          'The canary, the destructive arming gate and the validated diagnostic trigger are the three controls that can misreport storage health or erase data; a renamed control should fail the suite rather than silently stop being exercised.',
      },
    ],
  },
  {
    id: 'IMP-246',
    title: 'Cover the Growth, Rate of Gain and Litter Survival Lab',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the growth lab suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
        requiredSubstrings: ['Save Goal Curve', 'Largest Litter Cohort', 'Log / Edit Litter Weights'],
        rationale:
          'The goal-curve write, the cohort preset and the litter-outcome handoff are the three actions here that change stored data or navigate away; a renamed control should fail the suite rather than stop being exercised.',
      },
    ],
  },
  {
    id: 'IMP-247',
    title: 'Cover the personal barn journal timeline, editor and exports',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/journalScreen.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds: {', "'src/components/**': { statements:"],
        rationale:
          'This entry carries the current component floors; without them the journal suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/journalScreen.deep.render.test.tsx',
        requiredSubstrings: ['Create Journal Entry', 'Reset All Filters', 'Confirm'],
        rationale:
          'Creating an entry, resetting a dead-end filter and confirming a delete are the three paths here that write or destroy stored data; a renamed control should fail the suite rather than stop being exercised.',
      },
    ],
  },
  {
    id: 'IMP-248',
    title: 'Finish the content-word sweep: Workspace, Facility and Bench everywhere',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/App.tsx',
      'index.html',
      'vite.config.ts',
      'src/app/appConfig.interface.ts',
      'src/domain/models.ts',
      'src/domain/bench.ts',
      'src/domain/journal.ts',
      'src/domain/sqliteRowMappers.ts',
      'src/domain/sqliteRowWriters.ts',
      'src/domain/backupArchive.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/calendarExport.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/themePalette.ts',
      'src/domain/facilityBoard.ts',
      'src/domain/sampleData.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ["workspaceName: 'My Workspace'", "'Maintenance',"],
        rationale:
          'The workspace default and the task category are persisted values; if either drifts back to the old content word a fresh database starts with vocabulary the rest of the product no longer uses.',
      },
      {
        filePath: 'src/domain/bench.ts',
        requiredSubstrings: ['Bench Weight Check', 'Bench Note'],
        rationale:
          'These two titles are written into saved care logs, so they are the strings most likely to be restored by a well-meaning copy-paste from an old branch.',
      },
      {
        filePath: 'src/domain/pedigreePrintStyles.ts',
        requiredSubstrings: ['Classic Sage', 'My Theme'],
        rationale:
          'The print presets are shown in the style picker and stamped into generated documents; a rename that misses them leaves the old word on every printed pedigree.',
      },
    ],
  },
  {
    id: 'IMP-249',
    title: 'Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx',
        requiredSubstrings: [
          'Device is offline —',
          'Google session unavailable —',
          'Could not reach Google Calendar —',
          'Added 1 to Google Calendar; saved offline .ICS fallback for remaining',
        ],
        rationale:
          'These four are the sentences a breeder acts on when Google is unreachable, offline, or only partly saved; losing one leaves the fallback untested and the calendar silently empty.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/components/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-250',
    title: 'Reword the copy the vocabulary sweep left stiff',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/App.tsx',
      'src/components/BenchScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/FeedLedgerScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/JournalScreen.tsx',
      'src/components/ClientCrmScreen.tsx',
      'src/components/EconomicsLedgerScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/models.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/BenchScreen.tsx',
        requiredSubstrings: ['Quick Updates', 'Row / Section'],
        rationale:
          'The eyebrow and the filter label are the two pieces of Bench copy that named a show order and a building; a revert would quietly restore both.',
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ['Active Species', 'Farm & Breeder Details'],
        rationale:
          'The status ribbon previously labelled the active species as the active workspace, which is a wrong fact rather than a style choice.',
      },
    ],
  },
  {
    id: 'IMP-251',
    title: 'Cover the Platform Import Write and the Archived Herd Bundle Restore Paths',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/platformImportApply.test.tsx',
      'src/hooks/__tests__/archivedHerdBundles.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/platformImportApply.test.tsx',
        requiredSubstrings: [
          'import complete: 2 animals (3 parent links), 1 breedings, 1 logs.',
          'Could not import HerdBoss data: disk full',
          'applyPlatformImportPreview',
        ],
        rationale:
          'The receipt is the only record of what an import took in, and the refusal path is what proves the barn is left untouched; losing either leaves the write untested.',
      },
      {
        filePath: 'src/hooks/__tests__/archivedHerdBundles.test.tsx',
        requiredSubstrings: [
          'Archived herd bundle could not be loaded or verified.',
          'Deleted archive bundle from OPFS /archives.',
          'offloadedArchiveKey',
        ],
        rationale:
          'A restore that cannot read its bundle, a deleted archive, and the stubs that point at it are the three ways an offloaded herd is lost or resurrected; all three are pinned here.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-252',
    title: 'Cover the Photo Footprint Measurement and Cleanup Actions',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/photoMaintenanceActions.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/photoMaintenanceActions.test.tsx',
        requiredSubstrings: [
          'Photo check finished — zero orphan attachments found.',
          'No full-resolution photo payloads needed compacting.',
          'All animal photos already fit cleanly inside the active optimization preset.',
        ],
        rationale:
          'These three are the no-op answers a breeder sees most often; if one changes the panel would claim work it did not do, so each is pinned.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-253',
    title: 'Register the native file ingress the shell already implements',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'android-wrapper/app/src/main/AndroidManifest.xml',
      'scripts/verify-android.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-device-verification.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'android-wrapper/app/src/main/AndroidManifest.xml',
        requiredSubstrings: [
          'android.intent.action.VIEW',
          'android.intent.action.SEND',
          'application/vnd.sqlite3',
        ],
        rationale:
          'Without these filters the exported activity only answers the launcher, so IncomingFileBridge never runs no matter what the user taps in Files or the share sheet.',
      },
      {
        filePath: 'scripts/verify-android.ts',
        requiredSubstrings: ['Shell advertises the file ingress it implements'],
        rationale:
          'The static check is the thing that would have caught the missing filters; dropping it re-opens the same silent gap.',
      },
    ],
  },
  {
    id: 'IMP-254',
    title: 'Cover Chore Completion, Rescheduling and Care-Log Writes',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
        requiredSubstrings: [
          'Could not update task completion: write failed',
          'Weight Check logged.',
          'Could not save Weight Check entry: write failed',
        ],
        rationale:
          'The two failure messages are what a breeder sees when a save is refused, and the receipt is what confirms the log landed; losing any of them would leave the refusal path untested.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-255',
    title: 'Cover Delta Operation Merge and the Wiped-Recovery Actions',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx',
        requiredSubstrings: [
          'Merged 1 field operation(s) cleanly with zero collisions.',
          'Delta sync checked — no new remote operations needed applying.',
          'No OPFS vault backup found to restore.',
        ],
        rationale:
          'The merge receipts and the empty-sync answer are what tells a breeder whether their other device reached this barn; losing them leaves delta sync untested in both directions.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-256',
    title: 'Cover Species Removal and Animal Migration',
    category: 'species-ux',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/speciesAdminWrites.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/speciesAdminWrites.test.tsx',
        requiredSubstrings: [
          'Only empty species can be fully removed (Goat still has 1 record).',
          'At least one species must remain in your workspace.',
          'Moved 2 animals to Sheep.',
        ],
        rationale:
          'The two refusals are what protects a barn from losing a species with records and from losing its last species; the migration receipt is the only confirmation that the right animals moved.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements: ", "'src/engine/**': { statements: "],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-257',
    title: 'Retire the Pre-Rename Brand Spellings',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/domain/formatTags.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/domain/p2pSyncProtocol.ts',
      'src/domain/importers/pedigreeOcrParser.ts',
      'src/domain/__tests__/backupVault.test.ts',
      'src/storage/sqliteIdbPersistence.ts',
      'src/storage/localSyncChannels.ts',
      'src/storage/storageProtection.ts',
      'src/storage/crashLogger.ts',
      'src/storage/capturedIdeasStore.ts',
      'src/domain/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'vite.config.ts',
      'scripts/chunk-budget.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/sqliteIdbPersistence.ts',
        requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
        forbiddenSubstrings: ['LEGACY_IDB_DB_NAME'],
        rationale:
          'The main database opens under its canonical name only; a legacy constant or a copy-from hop here is what would reopen the old spelling.',
      },
      {
        filePath: 'src/storage/capturedIdeasStore.ts',
        requiredSubstrings: ["IDEAS_IDB_NAME = 'pedigree_ideas_v1'"],
        forbiddenSubstrings: ['LEGACY_IDEAS_IDB_NAME'],
        rationale:
          'Captured ideas are the one store a user writes without noticing; the old database name coming back would send new writes to a name the app no longer reads.',
      },
      {
        filePath: 'src/domain/formatTags.ts',
        requiredSubstrings: ["FORMAT_TAG_PREFIX = 'pedigree-'"],
        forbiddenSubstrings: ['LEGACY_FORMAT_TAG_PREFIX'],
        rationale:
          'One canonical prefix and one matcher is what keeps every writer and reader of backups, vaults, cohorts and canaries on the same tag.',
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: ["PEDIGREE_VAULT_FORMAT_TAG = 'pedigree-vault-v1'"],
        rationale:
          'The portable vault is the widest restore path; accepting the retired tag again would re-introduce the compatibility branch this change removed.',
      },
    ],
  },
  {
    id: 'IMP-258',
    title: 'Gate the Retired Pre-Rename Brand Spelling',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'scripts/verify-naming.ts',
      'package.json',
      '.github/workflows/ci.yml',
      'scripts/README.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/namingPolicy.ts',
        requiredSubstrings: ['RETIRED_BRAND_PATTERN', 'ALLOW_MARKER', 'docs/archive/'],
        rationale:
          'The rule has to exist with its archive exemption and marker intact; deleting or hollowing it out would let the retired spelling return unnoticed.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"verify:naming": "tsx scripts/verify-naming.ts"'],
        rationale:
          'A gate nobody runs protects nothing: the npm script is what puts it inside `npm run verify` and the CI chain.',
      },
    ],
  },
  {
    id: 'IMP-260',
    title: 'Finish the Pre-Rename Cleanup and Strip It From Every Artifact',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/domain/namingPolicy.ts',
      'src/domain/__tests__/namingPolicy.test.ts',
      'scripts/verify-naming.ts',
      'src/storage/localSyncChannels.ts',
      'src/engine/storage/resilientStorageAdapter.ts',
      'docs/decisions/0003-retire-pre-rename-storage-names.md',
      'CHANGELOG.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: ["BACKUP_SYNC_HANDLE_KEY = 'backup_sync_folder'"],
        forbiddenSubstrings: ['backup_sink_folder'],
        rationale:
          'One folder-handle key and one meta key: a fallback reader for a build that never shipped is dead compatibility surface.',
      },
      {
        filePath: 'src/engine/storage/resilientStorageAdapter.ts',
        requiredSubstrings: ["PORTABLE_STORAGE_BUNDLE_FORMAT = 'engine-storage-bundle'"],
        forbiddenSubstrings: ['core-storage-bundle'],
        rationale:
          'The portable bundle is written and read under one tag; accepting the pre-rename tag would restore data this app never produced.',
      },
      {
        filePath: 'src/domain/namingPolicy.ts',
        requiredSubstrings: ['ALLOW_MARKER', 'ARCHIVE_DIR'],
        rationale:
          'The three exemptions live in one tested module; losing the marker or the archive path would either block history or widen the gate.',
      },
    ],
  },
  {
    id: 'IMP-259',
    title: 'Cover the Diagnostics Repairs and Species Cleanup Writes',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx',
        requiredSubstrings: [
          'Database health repair complete (2 fix(es) applied safely with zero data loss).',
          'Purged 0 browser cache(s) & 0 service worker(s) and reset DB connection (1 animals intact).',
          'Could not restore factory defaults: disk full',
        ],
        rationale:
          'The repair receipt is the only confirmation that fixes were applied without data loss, the purge receipt is the only statement of what survived a cache wipe, and the failed-reset message is what proves a refused factory reset leaves the barn intact.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements: ", "'src/engine/**': { statements: "],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
  },
  {
    id: 'IMP-261',
    title: 'Chunk Budgets Get Measured Headroom for the Registry',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'scripts/chunk-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxChunks"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
        rationale:
          'The boot ceilings must not move with the data allowance: a raise there would let a shared-sanitizer import pull `fflate` into the boot path silently, which is exactly the regression the Q1 attempt hit.',
      },
    ],
  },
  {
    id: 'IMP-275',
    title: 'Emit Each Registry Part as Its Own Lazy Data Chunk',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: ['vite.config.ts', 'scripts/chunk-budget.json'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ["'improvement-registry-part-01'", "'improvement-registry-part-05'"],
        rationale:
          'Without the per-part rules the parts collapse back into one chunk, which puts the whole ledger on a single file again.',
      },
    ],
  },
  {
    id: 'IMP-262',
    title: 'Clip Long Prose in the Two Generated Ledgers',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/domain/ledgerContract.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/promptRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/ledgerContract.ts',
        requiredSubstrings: ['LEDGER_PROSE_LIMITS', 'export function clipLedgerProse'],
        rationale:
          'Both ledgers must clip through one helper; a second copy of the sentence-boundary rule is how the two generated logs drift apart again.',
      },
    ],
  },
  {
    id: 'IMP-263',
    title: 'Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/engine/codecs/csvCells.ts',
      'src/engine/codecs/textFormats.ts',
      'src/engine/primitives/sanitization.ts',
      'src/domain/feedInventory.ts',
      'scripts/chunk-budget.json',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/feedInventory.ts',
        requiredSubstrings: ["from '@engine/codecs/csvCells'", 'escapeCsvCell'],
        forbiddenSubstrings: ['function escapeCsvCell('],
        rationale:
          'The import is the fix and the local definition is the regression: a private escaper here silently drops the formula-injection guard from the feed ledger again.',
      },
      {
        filePath: 'src/engine/codecs/csvCells.ts',
        requiredSubstrings: ['sanitizeCsvFormulaCell', 'escapeCsvCellWithLimit'],
        forbiddenSubstrings: ["from 'fflate'", "from 'node:", 'document.', 'window.'],
        rationale:
          'This module exists because it has no dependencies: adding a ZIP, DOM or Node import here re-inflates the boot closure that made the original one-line fix impossible.',
      },
    ],
  },
  {
    id: 'IMP-264',
    title: 'Give the App Shell One Spelling per Route Name',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-02.ts',
      'src/domain/improvements/registry-part-03.ts',
      'src/domain/improvements/registry-part-04.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['ROUTES.herd'],
        forbiddenSubstrings: ["setRoute('home')", "setRoute('settings')", "route === 'importExport'"],
        rationale:
          'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
      },
      {
        filePath: 'src/components/routes/index.tsx',
        requiredSubstrings: ['export const ROUTES = {'],
        forbiddenSubstrings: ["setRoute('home')", "setRoute('settings')", "route === 'importExport'"],
        rationale:
          'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
      },
    ],
  },
  {
    id: 'IMP-265',
    title: 'Unify the Three Drifted ISO Date Parsers',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/domain/models.ts',
      'src/domain/growthAnalytics.ts',
      'src/domain/pedigreeAnalytics.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/__tests__/modelsDateParsing.test.ts',
      'scripts/chunk-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ['export function parseIsoUtcMs', 'Number.isFinite(ms) ? ms : null'],
        rationale: 'One parser, one contract: `null` for anything that is not a real calendar date.',
      },
      {
        filePath: 'src/domain/reportGenerators.ts',
        requiredSubstrings: ['parseIsoUtcMs'],
        forbiddenSubstrings: ['function parseIsoUtcMs('],
        rationale: 'A local copy here is what dropped `.trim()` and split report ranges from analytics.',
      },
      {
        filePath: 'src/domain/growthAnalytics.ts',
        requiredSubstrings: ['parseIsoUtcMs'],
        forbiddenSubstrings: ['function parseIsoUtcMs('],
        rationale: 'Growth charts must read the same date contract as reports, not a copy.',
      },
      {
        filePath: 'src/domain/pedigreeAnalytics.ts',
        requiredSubstrings: ['parseIsoUtcMs'],
        forbiddenSubstrings: ['function parseIsoUtcMs('],
        rationale: 'Pedigree age maths must read the same date contract as reports, not a copy.',
      },
    ],
  },
  {
    id: 'IMP-266',
    title: 'Collapse Ten Species-Switch Reset Effects Into One Hook',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/utils/useSpeciesReset.ts',
      'src/components/BenchScreen.tsx',
      'src/components/FacilityPenBoard.tsx',
      'src/components/CoatExplorerSandbox.tsx',
      'src/components/GrowthAndSurvivalLab.tsx',
      'src/components/FeedLedgerScreen.tsx',
      'src/components/BreedingScreen.tsx',
      'src/components/PairingComparisonMatrix.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'scripts/chunk-budget.json',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/utils/useSpeciesReset.ts',
        requiredSubstrings: ['export function useSpeciesReset', 'resetRef.current = reset', '[speciesName]'],
        forbiddenSubstrings: ['[speciesName, reset]'],
        rationale:
          'The ref is why no caller needs a suppression: listing `reset` instead would re-run the reset on every render.',
      },
      {
        filePath: 'src/components/GrowthAndSurvivalLab.tsx',
        requiredSubstrings: ['useSpeciesReset('],
        forbiddenSubstrings: ['eslint-disable-line react-hooks/exhaustive-deps'],
        rationale: 'The suppressed-dependency reset is the bug this hook removed; a re-added disable is a regression.',
      },
    ],
  },
  {
    id: 'IMP-267',
    title: 'Classify the Comment-Only Catches That Stated No Reason',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/engine/codecs/archiveAndCsvUtils.ts',
      'src/engine/storage/lanWebRtcTransport.ts',
      'src/engine/storage/opfsStream.ts',
      'src/storage/opfsStorage.ts',
      'src/storage/webImageOptimizer.ts',
      'src/utils/webFileActions.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: ['treat it as absent and rebuild it from the archive directory below'],
        forbiddenSubstrings: ['// Rebuild below if index JSON corrupted'],
        rationale:
          'A corrupt index must read as "rebuild me", not as an empty archive list — the comment is the only place that distinction is written down.',
      },
    ],
  },
  {
    id: 'IMP-268',
    title: 'Gate Every Optional Storage Member Behind a Capability Flag',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/engine/storage/storageAdapter.interface.ts',
      'src/engine/storage/browserStorageAdapters.ts',
      'src/engine/storage/nativeBridgeStorageAdapter.ts',
      'src/engine/storage/sqliteWasmStorageAdapter.ts',
      'src/engine/storage/resilientStorageAdapter.ts',
      'src/engine/storage/__tests__/storageOperationParity.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/storage/storageAdapter.interface.ts',
        requiredSubstrings: [
          'supportsFlush: boolean',
          'supportsClose: boolean',
          'export function hasStorageOperation',
          'export function assertStorageOperation',
        ],
        rationale:
          'A flag without the helper invites a direct `adapter.flush` probe again; the pair is what makes the absence loud.',
      },
      {
        filePath: 'src/engine/storage/nativeBridgeStorageAdapter.ts',
        requiredSubstrings: ['supportsFlush: false', 'supportsClose: false'],
        rationale:
          'The native bridge has no flush or close, and the iOS path must say so rather than appear to buffer.',
      },
    ],
  },
  {
    id: 'IMP-269',
    title: 'One Engine Page Shell for 21 Export Documents',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/engine/render/htmlDocument.ts',
      'src/engine/render/__tests__/htmlDocument.test.ts',
      'src/domain/showDocuments.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/batchPrint.ts',
      'src/domain/judgeNotebook.ts',
      'src/domain/journal.ts',
      'src/domain/mileageTaxLog.ts',
      'src/domain/breederShowcase.ts',
      'src/domain/shareablePedigreeCard.ts',
      'src/domain/alternativeCertificates.ts',
      'src/domain/binder.ts',
      'src/domain/economicsLedger.ts',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/render/htmlDocument.ts',
        requiredSubstrings: ['export function renderHtmlDocument', '<style>${styles}</style>', '<body>${body}</body>'],
        forbiddenSubstrings: ["from '"],
        rationale:
          'The shell must keep inserting styles and body verbatim and stay import-free: a dependency here is pulled into boot through the two boot-resident exporters.',
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['engine[\\\\/]render[\\\\/]htmlDocument'],
        rationale:
          'The shell must stay grouped into the existing boot chunk: as a standalone shared module it adds a boot chunk and 1 KiB, which is what the guardrail exists to prevent.',
      },
      {
        filePath: 'src/domain/batchPrint.ts',
        requiredSubstrings: ["from '@engine/render/htmlDocument'"],
        forbiddenSubstrings: ['<!DOCTYPE html>'],
        rationale:
          'Five of the 21 builders live here; an inlined doctype means one pipeline quietly left the shared shell.',
      },
      {
        filePath: 'src/domain/binder.ts',
        requiredSubstrings: ["from '@engine/render/htmlDocument'"],
        forbiddenSubstrings: ['<!DOCTYPE html>'],
        rationale:
          'The binder carries the largest CSS block and the conditional accent-ink meta line; both must go through the shell unchanged.',
      },
    ],
  },
  {
    id: 'IMP-270',
    title: 'Split the Care-Log Mutations Out of the Workspace Store',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useCareLogActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/careLogActions.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useCareLogActions.ts',
        requiredSubstrings: [
          'export function useCareLogActions',
          'addCareLogAction',
          'commitBenchEntryAction',
          'deleteCareLogAction',
        ],
        rationale:
          'The weight/leg cascade lives beside the care-log write only because these three actions are the only writers of both.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useCareLogActions({'],
        forbiddenSubstrings: ['const addCareLog = useCallback('],
        rationale:
          'A reintroduced inline `addCareLog` copy would silently diverge from the cascade the slice tests pin.',
      },
    ],
  },
  {
    id: 'IMP-271',
    title: 'One Move Rule for Species Cards and Species-Hub Blocks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useSpeciesOrdering.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesOrdering.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesOrdering.ts',
        requiredSubstrings: [
          'export function moveItemInOrder',
          'reorderSpeciesCardsUnqueued',
          'moveSpeciesHubBlockAction',
        ],
        rationale:
          'One move rule only: `moveItemInOrder` is the only place the boundary math may live, and its no-op return stays `null` so a boundary move writes nothing.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesOrdering({'],
        forbiddenSubstrings: ['const moveSpeciesCard = useCallback('],
        rationale:
          'An inline card-mover again would bypass the shared boundary check that keeps no-op moves from writing.',
      },
    ],
  },
  {
    id: 'IMP-272',
    title: 'Settings Writes Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useSettingsActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/settingsActions.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSettingsActions.ts',
        requiredSubstrings: [
          'export async function updateSettingsInternalAction',
          'togglePinSpeciesLandingAction',
          'setSnapshot((prev) => (prev ? { ...prev, settings: updated } : prev))',
        ],
        rationale:
          'The ref alone is not enough: settings must also reach the rendered tree, and the one line that does it is easy to lose in a rewrite.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSettingsActions({'],
        forbiddenSubstrings: ['const updateSettingsInternal = useCallback('],
        rationale:
          'A second inline settings-writer would drift from the tested protocol (rev bump, outbox diff, both snapshot copies).',
      },
    ],
  },
  {
    id: 'IMP-273',
    title: 'Species Profile Writes Get Their Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useSpeciesProfileWrites.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesProfileWrites.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesProfileWrites.ts',
        requiredSubstrings: [
          'export async function deleteSpeciesProfileAction',
          'countAllSpeciesRecords',
          'goHome',
        ],
        forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
        rationale:
          'Removal must keep its records guard, and the slice may never import from the store it is split out of — that is the cycle the narrowed `goHome` port exists to avoid.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesProfileWrites({'],
        forbiddenSubstrings: ['const deleteSpeciesProfile = useCallback('],
        rationale:
          'A second inline delete would bypass the safety snapshot and the pin cleanup that the removal path owns.',
      },
    ],
  },
  {
    id: 'IMP-274',
    title: 'Ledger Prose Stops Moving the Code Budgets',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: [
      'scripts/chunk-budget.json',
      'scripts/verify-chunk-graph.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"dataChunks"',
          '"improvement-registry"',
          '"dataChunkKiB"',
          '"dataChunkKiB"',
        ],
        rationale:
          'Without the declaration the registry prose silently re-enters the code budgets and the per-entry raise treadmill returns.',
      },
      {
        filePath: 'scripts/verify-chunk-graph.ts',
        requiredSubstrings: ['isDataChunk', 'dataChunkKiB', 'no data chunks declared'],
        rationale:
          'The exclusion must stay implemented — and declaring no data chunk is an error, not a default — or the split is cosmetic.',
      },
    ],
  },
  {
    id: 'IMP-277',
    title: 'The Crash Log Stays Capped While the App Is Open',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/crashLogger.ts',
      'src/storage/__tests__/crashLoggerWritePruning.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/crashLogger.ts',
        requiredSubstrings: [
          'RETENTION_PRUNE_EVERY_N_WRITES',
          'scheduleRetentionPrune()',
          'retentionPruneInFlight',
        ],
        rationale:
          'Without the write counter the prune runs only at boot and on a config change, so a long session grows past the cap again.',
      },
      {
        filePath: 'src/storage/__tests__/crashLoggerWritePruning.test.ts',
        requiredSubstrings: [
          'prunes the IndexedDB store back to the 500-entry cap',
          'drops entries older than the retention window without waiting for a restart',
        ],
        rationale:
          'Both limits need a test that keeps logging inside one session — a boot-time prune passes a weaker test.',
      },
    ],
  },
  {
    id: 'IMP-276',
    title: 'The Suggestions Backlog Protection Is Now a Checked Invariant',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'docs/plans/suggestions-backlog.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'docs/plans/suggestions-backlog.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'this file is permanent project documentation',
        ],
        rationale:
          'The line-1 marker is what keeps an automated sync from deleting the file; the note is what keeps a human from clearing it.',
      },
    ],
  },
  {
    id: 'IMP-278',
    title: 'Species Backups and Migration Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesBackupAndMigration.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
        requiredSubstrings: [
          'export async function migrateAnimalsSpeciesAction',
          'saveSafetyRollingBackup(currentSnapshot)',
          'replaceSnapshot(result.snapshot)',
        ],
        forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
        rationale:
          'A whole-species rewrite must take the safety snapshot first and never import the store it was split out of.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesBackupAndMigration({'],
        forbiddenSubstrings: ['const migrateAnimalsSpecies = useCallback('],
        rationale:
          'A second inline migration would skip the safety snapshot and the selection cleanup the slice owns.',
      },
    ],
  },
  {
    id: 'IMP-279',
    title: 'Entity Adapters and Their CRUD Calls Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useEntityAdapters.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/entityAdapters.test.ts',
      'src/hooks/__tests__/slicePorts.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useEntityAdapters.ts',
        requiredSubstrings: [
          'export async function ignoreAnimalConflictsAction',
          'export async function restoreAnimalConflictAlertAction',
          'export async function assignAnimalToCageAction',
        ],
        forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
        rationale:
          'The conflict and location writes must stay plain port-driven functions that never import the store they were split out of, or the test path and the store path drift apart again.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useEntityAdapters({'],
        forbiddenSubstrings: ['const ignoreAnimalConflicts = useCallback('],
        rationale:
          'A second inline conflict handler would write the animal without the summary recomputation the slice owns.',
      },
    ],
  },
  {
    id: 'IMP-280',
    title: 'Breeding Writes and the Task Save Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useBreedingAndTasks.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/breedingAndTasks.test.ts',
      'src/hooks/__tests__/slicePorts.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useBreedingAndTasks.ts',
        requiredSubstrings: [
          'export async function saveTaskAction',
          'afterSave: async ({ row: task, prev, snapshot: currentSnapshot })',
          'export function downloadOfflineIcsForTasksAction',
        ],
        rationale:
          'The calendar hand-off only exists on a new dated chore; loosening that condition would re-offer every saved chore to the calendar, and the export path must stay one shared function.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useBreedingAndTasks({'],
        forbiddenSubstrings: ['const saveTask = useCallback('],
        rationale:
          'A second inline task save would drop the calendar hand-off or the queue/revision/outbox order the controller guarantees.',
      },
    ],
  },
  {
    id: 'IMP-281',
    title: 'Workspace Store Split: Species Purges and Task Calendar Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useSpeciesDataActions.ts',
      'src/hooks/workspaceStore/useTaskCalendarActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesDataActions.test.ts',
      'src/hooks/workspaceStore/README.md',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
      'EXTRACTION_INVENTORY.md',
      'docs/README.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesDataActions.ts',
        requiredSubstrings: [
          'seedAllPredefinedSpeciesAction',
          'deleteSpeciesNonTestingDataAction',
          'deleteAllSpeciesRecordsAction',
        ],
        rationale:
          'The three purges must stay named exports so the coverage suite can drive them without mounting the store.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useTaskCalendarActions.ts',
        requiredSubstrings: ['confirmGoogleCalendarSyncAction', 'rescheduleTaskAction'],
        rationale:
          'Splitting the calendar surface must not move delivery back into the store.',
      },
    ],
  },
  {
    id: 'IMP-282',
    title: 'Workspace Store Split: Shows, Collections and Sync Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/useShowAndFeedActions.ts',
      'src/hooks/workspaceStore/useCollectionActions.ts',
      'src/hooks/workspaceStore/useSyncActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/README.md',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
      'EXTRACTION_INVENTORY.md',
      'docs/README.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
        requiredSubstrings: ['saveShowAction', 'applyShowLegDeltasAction'],
        rationale:
          'A show placement and its leg deltas must stay one action, so a save can never publish legs that disagree with the placement.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
        requiredSubstrings: ['saveLedgerEntry', 'importBackupArchiveBytes'],
        rationale:
          'Every collection save still goes through the same revision → outbox → reload order; backup import must stay in this slice so it keeps using the same queue.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
        requiredSubstrings: ['importDeltaOperations', 'createAndVerifyPreUpgradeBackup'],
        rationale:
          'The delta import is the only writer of remote operations and the pre-upgrade backup is the only path that verifies before it promises safety.',
      },
    ],
  },
  {
    id: 'IMP-283',
    title: 'Module Status Is the Single Visibility Gate for Screens, Routes and Chunks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/app/appConfig.ts',
      'src/app/README.md',
      'src/engine/primitives/appConfig.ts',
      'src/domain/deepLinkRoutes.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/__tests__/moduleGating.render.test.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/hydrogen_module_gating.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ['export function isAppRouteEnabled', 'isModuleEnabled(config, routeId)'],
        rationale:
          'One predicate is what makes a hidden module disappear everywhere; a second route list in the shell is how a card and a shortcut end up disagreeing.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['isAppRouteEnabled(store.route) ? store.route : ROUTES.home', 'isAppRouteEnabled(entry.route)'],
        rationale:
          'The guarded `route` is what stops a hidden screen rendering (and fetching its chunk); without it the store route wins the first render.',
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['isAppRouteEnabled(moduleId)', 'HUB_BLOCK_MODULE_IDS'],
        rationale:
          'Cards and hub blocks are the loudest surface: a hidden module that still shows a card sends the owner to a screen the app will bounce back from.',
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ["isAppRouteEnabled('healthReference')"],
        rationale:
          'The animal page is the second place a vet asks for a care guide; a hidden library must not leave a launcher that opens nothing.',
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ["isAppRouteEnabled('healthReference') && onOpenHealthReference", 'Health Library'],
        rationale:
          'Settings exposes the library twice (header action and backup section); gating only one leaves a second door into a hidden module.',
      },
      {
        filePath: 'src/domain/deepLinkRoutes.ts',
        requiredSubstrings: ['isRouteEnabled?: (route: DeepLinkableRouteName) => boolean'],
        rationale:
          'A `?route=` link to a shelved screen must be rejected at resolution, before the shell has a route to normalise.',
      },
    ],
  },
  {
    id: 'IMP-284',
    title: 'The Pages Publication Pipeline Is a Gated Invariant, Not Prose',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'scripts/verify-pages-publication.ts',
      'package.json',
      '.github/workflows/ci.yml',
      'scripts/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-pages-publication.ts',
        requiredSubstrings: ['oven-sh/setup-bun@v2', 'actions/deploy-pages@v4', 'workflow_dispatch'],
      },
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['oven-sh/setup-bun@v2', 'bun install', 'bun scripts/verify-site-identity.ts'],
      },
    ],
  },
  {
    id: 'IMP-285',
    title: 'Storage Housekeeping Is Its Own Store Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useDiagnosticsMaintenance.ts',
      'src/hooks/__tests__/diagnosticsMaintenance.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useDiagnosticsMaintenance({', 'resetSelections: () => {'],
        forbiddenSubstrings: ['const analyzePhotoStorageFootprint = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/useDiagnosticsMaintenance.ts',
        requiredSubstrings: [
          'export interface DiagnosticsMaintenanceStoragePort',
          'purgeCorruptedCachesAndRecoverAction',
          'rebuildCleanDatabase',
          'saveSafetyRollingBackup',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/diagnosticsMaintenance.test.ts',
        requiredSubstrings: ['pruneOrphanAnimalPhotosAction', 'purgeCorruptedCachesAndRecoverAction'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
  },
  {
    id: 'IMP-286',
    title: 'Species Selection Is a Derived, Tested Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useSpeciesSelection.ts',
      'src/hooks/workspaceStore/workspaceRoutes.ts',
      'src/hooks/__tests__/speciesSelection.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesSelection({', 'extends SpeciesBaseData', 'export type { WorkspaceRoute } from'],
        forbiddenSubstrings: ['const isNonSpeciesRoute = NON_SPECIES_ROUTES.has(route);'],
      },
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesSelection.ts',
        requiredSubstrings: [
          'buildSpeciesBaseData',
          'buildSpeciesConflictSummary',
          'buildSpeciesCoiMap',
          'NON_SPECIES_ROUTES',
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/workspaceRoutes.ts',
        requiredSubstrings: ['export type WorkspaceRoute', 'export const NON_SPECIES_ROUTES'],
      },
      {
        filePath: 'src/hooks/__tests__/speciesSelection.test.ts',
        requiredSubstrings: ['buildSpeciesBaseData', 'buildSpeciesConflictSummary', 'buildSpeciesCoiMap'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
  },
  {
    id: 'IMP-287',
    title: 'Any Registered Module Can Be Hidden, Framework or Content',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/app/appConfig.ts',
      'src/App.tsx',
      'src/components/__tests__/moduleGating.render.test.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: [
          'APP_MODULES.some(',
          "module.status === 'active'",
          'LEGACY_FEATURE_MODULE_IDS.map',
        ],
        rationale:
          'The legacy switches must stay a render of the registry; a second hardcoded `enabled: true` is how a hidden module keeps answering on.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          'const openHubDoor = isAppRouteEnabled(ROUTES.importExport) ? openImportExportHub : undefined',
        ],
        rationale:
          'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
      },
      {
        filePath: 'src/components/routes/home.tsx',
        requiredSubstrings: ['onOpenImportExportHub={openHubDoor}'],
        rationale:
          'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
      },
      {
        filePath: 'src/components/__tests__/moduleGating.render.test.tsx',
        requiredSubstrings: ['isModuleEnabled(config, moduleId)', 'pre-registry feature switches'],
        rationale:
          'The sweep is the proof that hiding is category-blind; it fails the moment a registration is exempted or the two switches drift apart.',
      },
    ],
  },
  {
    id: 'IMP-288',
    title: 'Backup Hydration Is Its Own Tested Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useBackupExports.ts',
      'src/hooks/__tests__/backupExports.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useBackupExports({', 'Pedigree neighbourhood lookup'],
        forbiddenSubstrings: ['const hydrateSnapshotForExport = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/useBackupExports.ts',
        requiredSubstrings: [
          'hydrateSnapshotForExportAction',
          'saveSafetyRollingBackupAction',
          'mirrorSnapshotToNativeVaultIfWrappedAction',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/backupExports.test.ts',
        requiredSubstrings: ['hydrateSnapshotForExportAction', 'saveSafetyRollingBackupAction'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
  },
  {
    id: 'IMP-289',
    title: 'Pedigree Lookup Is Its Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/usePedigreeLookup.ts',
      'src/hooks/__tests__/pedigreeLookup.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['usePedigreeLookup({', 'Snapshot reload'],
        forbiddenSubstrings: ['const loadPedigreeNeighborhood = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/usePedigreeLookup.ts',
        requiredSubstrings: [
          'loadPedigreeNeighborhoodAction',
          'checkPedigreeBranchesHaveAncestorsAction',
          'loadedArchiveKeysRef',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/pedigreeLookup.test.ts',
        requiredSubstrings: ['loadPedigreeNeighborhoodAction', 'checkPedigreeBranchesHaveAncestorsAction'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
  },
  {
    id: 'IMP-290',
    title: 'Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/crashLogger.ts',
      'src/domain/supportBundle.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/CrashErrorBoundary.tsx',
      'src/storage/__tests__/crashLoggerRetention.test.ts',
      'src/storage/__tests__/crashLoggerGlobals.test.ts',
      'src/domain/__tests__/supportBundle.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/code-spaghetti-audit.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/crashLogger.ts',
        requiredSubstrings: [
          'PRESSURE_LOG_COOLDOWN_MS',
          'shouldLogPressureSample',
          'MAX_IN_MEMORY_DEBUG_ENTRIES',
          'RETENTION_PRUNE_EVERY_N_WRITES',
          "store.index('timestampMs')",
        ],
        rationale:
          'Removing any one of these puts the heartbeat and the 30-second sampler back in front of real errors in a 500-entry window, or returns the prune to a full-store read.',
      },
      {
        filePath: 'src/domain/supportBundle.ts',
        requiredSubstrings: [
          "mailto:${email ? encodeURIComponent(email) : ''}",
          'none configured',
        ],
        rationale:
          'The draft must keep opening with an empty To field while no support address exists, and must say so in the body.',
      },
    ],
  },
  {
    id: 'IMP-291',
    title: 'Framework Capabilities Are Gated Inside the Hub and Settings',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/App.tsx',
      'src/components/SchedulerGantt.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      'src/components/__tests__/schedulerGantt.render.test.tsx',
      'docs/code-spaghetti-audit.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: [
          'const EXPORTER_MODULE_IDS',
          "const csvImportEnabled = isAppRouteEnabled('csv-importer')",
          "const peerSyncEnabled = isAppRouteEnabled('p2p-sync')",
        ],
        rationale:
          'The hub is where every framework capability becomes a button; a predicate missing here leaves a hidden module fully usable.',
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: [
          "const calendarModuleEnabled = isAppRouteEnabled('ics-calendar')",
          "const peerSyncModuleEnabled = isAppRouteEnabled('p2p-sync')",
        ],
        rationale:
          'Settings holds the second door into the calendar and sync modules; gating only the hub would leave its subunit and preview notice behind.',
      },
      {
        filePath: 'src/components/SchedulerGantt.tsx',
        requiredSubstrings: ['p2pSyncEnabled?: boolean', 'p2pSyncEnabled && showP2pDrawer'],
        rationale:
          'The scheduler drawer pairs devices over the LAN; leaving it ungated keeps the peer-sync module reachable from a content screen.',
      },
      {
        filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
        requiredSubstrings: [
          'ImportExportHubScreen framework-module gating',
          "HIDDEN_MODULES.add('csv-exporter')",
        ],
        rationale:
          'The test is what proves a framework flip reaches the hub instead of only unmounting its route.',
      },
    ],
  },
  {
    id: 'IMP-292',
    title: 'Store Facades Get Their First Consumer',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/components/speciesDashboardStoreProps.ts',
      'src/App.tsx',
      'src/hooks/workspaceStore/useTaskCalendarActions.ts',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-store-facade-adoption.yaml',
    ],
    invariants: [
      {
        filePath: 'src/components/speciesDashboardStoreProps.ts',
        requiredSubstrings: [
          'export function buildSpeciesDashboardScreenProps',
          "from '../hooks/workspaceStore/storeFacades'",
        ],
        rationale:
          'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the dashboard.',
      },
      {
        filePath: 'src/components/routes/dashboard.tsx',
        requiredSubstrings: ['buildSpeciesDashboardScreenProps({'],
        forbiddenSubstrings: ['onCompleteBreedingTask={store.completeBreedingTaskWithOutcome}'],
        rationale:
          'The shell passes the builder its sources, not the 46 dashboard attributes; a hand-wired block coming back is the state this entry replaces.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useTaskCalendarActions.ts',
        requiredSubstrings: ["from './useBreedingAndTasks'"],
        forbiddenSubstrings: ['function downloadOfflineIcsForTasksAction'],
        rationale:
          'One .ICS implementation only: the calendar slice imports the shared function instead of carrying its own copy.',
      },
    ],
  },
  {
    id: 'IMP-293',
    title: 'Backup File Transfers Are Their Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useBackupFileTransfers.ts',
      'src/hooks/__tests__/backupFileTransfers.test.ts',
      'src/hooks/workspaceStore/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useBackupFileTransfers({', 'Backups, restores and wipe recovery'],
        forbiddenSubstrings: ['const exportSqliteBytes = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: [
          'exportSqliteBytesAction',
          'inspectSqliteRestoreBytesAction',
          'importSqliteBytesAction',
          'Pre-SQLite-import safety snapshot',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/backupFileTransfers.test.ts',
        requiredSubstrings: ['Blocked empty SQLite export', 'saveSafetyRollingBackup'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        // Shape tokens, not measurements: the bundle moved with the icon re-render and this
        // entry's own rationale says the next slice that moves it turns these keys back into
        // shapes, so the numbers no longer churn here.
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
  },
  {
    id: 'IMP-294',
    title: 'Admin Page: The Hide List Read Back as a Chart',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/components/AdminScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/__tests__/adminScreen.render.test.tsx',
      'src/app/adminModuleReference.ts',
      'src/app/__tests__/adminModuleReference.test.ts',
      'src/app/ModuleHider.ts',
      'src/app/README.md',
      'src/components/README.md',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ['ADMIN_MODULE_REFERENCE', 'buildAdminModuleChart', 'Is this even a thing?'],
      },
      {
        filePath: 'src/app/moduleHiderIds.ts',
        requiredSubstrings: ['export type AppModuleId', "'admin',"],
      },
      {
        filePath: 'src/components/routes/index.tsx',
        requiredSubstrings: ['admin: adminRoute'],
      },
      {
        filePath: 'src/components/routes/admin.tsx',
        requiredSubstrings: ['AdminScreen'],
      },
    ],
  },
  {
    id: 'IMP-295',
    title: 'The Hide List Becomes the Module Hider, With a Written Contract',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/app/ModuleHider.ts',
      'src/app/README.md',
      'src/app/adminModuleReference.ts',
      'src/app/index.ts',
      'src/app/pedigreeAppConfig.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/App.tsx',
      'src/components/AdminScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'vite.config.ts',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'Hiding is a **surface** switch'],
      },
      {
        filePath: 'src/components/ModuleReferenceScreen.tsx',
        requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'Hiding removes', 'Hiding leaves alone'],
      },
      {
        filePath: 'src/app/README.md',
        requiredSubstrings: ['## The Module Hider', '**Hides:**', '**Keeps:**'],
      },
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'neither served nor precached'],
      },
    ],
  },
  {
    id: 'IMP-296',
    title: 'Admin Owns the Prompts Directory and the Suggestion Backlog',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/app/ModuleHider.ts',
      'src/app/adminModuleReference.ts',
      'src/app/README.md',
      'src/app/__tests__/moduleHider.test.ts',
      'src/App.tsx',
      'src/components/AdminScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/moduleHiderIds.ts',
        requiredSubstrings: ["MODULE_OWNERS", "prompts: 'admin',", "suggestions: 'admin',"],
      },
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ['Follows Admin', 'Suggestion Backlog it owns'],
      },
      {
        filePath: 'src/components/AdminScreen.tsx',
        requiredSubstrings: ['all three screens and their shortcuts together'],
      },
    ],
  },
  {
    id: 'IMP-297',
    title: 'Herd Registry Props Builder, and Tests for the Facade Seam',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/components/herdScreenStoreProps.ts',
      'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
      'src/App.tsx',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-store-facade-adoption.yaml',
    ],
    invariants: [
      {
        filePath: 'src/components/herdScreenStoreProps.ts',
        requiredSubstrings: [
          'export function buildHerdScreenProps',
          "from '../hooks/workspaceStore/storeFacades'",
        ],
        rationale:
          'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the herd registry.',
      },
      {
        filePath: 'src/components/routes/index.tsx',
        requiredSubstrings: ['ROUTE_VIEWS'],
        forbiddenSubstrings: ['requestedConflictFocusNonce={store.requestedHerdConflictNonce}'],
        rationale:
          'The shell passes the builder its sources, not the herd registry attributes; the hand-wired block coming back is the state this entry replaces.',
      },
      {
        filePath: 'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
        requiredSubstrings: [
          'toHaveBeenCalledWith(SPECIES',
          'showHomeSummaryGrid: false }, { silent: true }',
        ],
        rationale:
          'The species forwarding and the silent settings patch are the two wrappers a type cannot protect; the test is what stops them drifting.',
      },
    ],
  },
  {
    id: 'IMP-298',
    title: 'The OPFS Leaf Helpers Skip the App Facade',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/localSyncChannels.ts',
      'src/storage/storageProtection.ts',
      'src/storage/capturedIdeasStore.ts',
      'src/storage/offThreadWorkerClient.ts',
      'src/storage/archiveAndImport.worker.ts',
      'scripts/chunk-cycle-allowlist.json',
      'scripts/chunk-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: ["safeAwaitOpfsClose, safeAwaitOpfsFlush } from '@engine/storage/opfsStream'"],
      },
      {
        filePath: 'src/storage/storageProtection.ts',
        requiredSubstrings: ["import { isOpfsSupported } from '@engine/storage/opfsStream'"],
      },
      // The allowlist row this entry pinned ("offThreadWorkerClient <-> storage-sqlite <->
      // storage-sync") was removed with the cycle it froze; IMP-426 now holds the whole file at
      // zero rows, which is the stronger guard, so there is nothing left to pin here.

    ],
  },
  {
    id: 'IMP-299',
    title: 'The Verify Sweep Runs the Suite Once, Locally and in CI',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      '.github/workflows/ci.yml',
      'package.json',
      'AGENTS.md',
      'src/domain/improvements/registry-part-01.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'package.json',
        requiredSubstrings: ['npm run lint && npm run verify:improvements', 'npm run verify:coverage'],
        forbiddenSubstrings: ['npm run lint && npm test &&'],
        rationale:
          'One test execution per sweep: the coverage gate already runs every test file, so the verify chain must not call the bare test script again.',
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:coverage', 'npm run verify:improvements'],
        forbiddenSubstrings: ['run: npm test'],
        rationale:
          'CI still has to run the suite and block a merge on a failing test; the coverage step does both in one execution.',
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['with the full suite running once inside `verify:coverage`'],
        rationale:
          'The documented shortcut has to describe what the sweep actually runs, or the next reader reintroduces the second run.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
        rationale:
          'Every registry entry grows the data chunk, so the ceiling is re-measured here whenever an entry lands; the numbers stay shapes so the next entry does not break them.',
      },
    ],
  },
  {
    id: 'IMP-300',
    title: 'The Plan Status Is One Line, Not a Name List',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'scripts/verify-plans.ts',
      'GEMINI.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-plans.ts',
        requiredSubstrings: ['PLANS mine=', '--mine', '--verbose'],
      },
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['PLANS:', 'held_by:'],
      },
    ],
  },
  {
    id: 'IMP-301',
    title: 'Diagnostics Show Their Retention and Honor a Saved Support Address',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/crashLogger.ts',
      'src/domain/supportBundle.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/storage/__tests__/crashLogger.test.ts',
      'src/domain/__tests__/supportBundle.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/crashLogger.ts',
        requiredSubstrings: ['normalizeSupportEmail', "openCursor(null, 'prev')", 'MAX_IDB_ENTRIES'],
        rationale:
          'Dropping the address normalizer or the capped cursor read brings back a discarded recipient and a full-store read.',
      },
      {
        filePath: 'src/domain/supportBundle.ts',
        requiredSubstrings: ['MAX_BUNDLE_LOG_ENTRIES'],
        rationale:
          'Without the cap a mail bundle grows with the store; 200 newest entries explain a failure without shipping everything.',
      },
    ],
  },
  {
    id: 'IMP-302',
    title: 'The Sync Outbox and Conflict Log Can No Longer Grow Forever',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/localSyncChannels.ts',
      'src/storage/__tests__/localSyncChannelsCaps.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: [
          'MAX_SYNC_OUTBOX_OPERATIONS',
          'MAX_SYNC_CONFLICT_ENTRIES',
          'selectExportedOperationsToTrim',
          'recordExportedSyncOperations',
          'Sync Outbox Is Full',
        ],
        rationale:
          'Removing either constant returns the store to unbounded growth, and losing the exported proof or the selector turns the trim back into data loss.',
      },
    ],
  },
  {
    id: 'IMP-303',
    title: 'Milestones Are Progress Notes, Not Stopping Points',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'GEMINI.md',
      'prompts/resume_backlog_plan_prompt.md',
      'prompts/start_new_backlog_prompt.md',
      'docs/plans/suggestions-backlog.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['not a stopping point'],
        rationale:
          'Without this the execution policy reads as permission to halt at every milestone again.',
      },
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: ['not a stopping point'],
        rationale:
          'The resume workflow is where the checkpoint wording used to make a green milestone end the run.',
      },
      {
        filePath: 'docs/plans/suggestions-backlog.md',
        requiredSubstrings: ['not a global rule'],
        rationale:
          'The gate must say it is the owner intake rule, or agents keep treating an open handoff as a lock on unrelated repair work.',
      },
    ],
  },
  {
    id: 'IMP-304',
    title: 'Developer Console Props Builder',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/components/developmentScreenStoreProps.ts',
      'src/App.tsx',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-store-facade-adoption.yaml',
    ],
    invariants: [
      {
        filePath: 'src/components/developmentScreenStoreProps.ts',
        requiredSubstrings: [
          'export function buildDevelopmentScreenProps',
          "from '../hooks/workspaceStore/storeFacades'",
        ],
        rationale:
          'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the developer console.',
      },
      {
        filePath: 'src/components/routes/development.tsx',
        requiredSubstrings: ['buildDevelopmentScreenProps({'],
        forbiddenSubstrings: ['onRepairDatabaseHealth={store.runHealthCheckAndRepair}'],
        rationale:
          'The shell passes the builder its sources; the repair, purge and reset buttons must keep their one mapping, not a second hand-wired block.',
      },
    ],
  },
  {
    id: 'IMP-305',
    title: 'Screens Reach the Store Only Through the Facades',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/workspaceStore/storeFacades.ts',
      'scripts/verify-facades.ts',
      'package.json',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/speciesDashboardStoreProps.ts',
      'src/components/herdScreenStoreProps.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-facades.ts',
        requiredSubstrings: ['STORE_IMPORT', 'workspaceStore/storeFacades', 'verify:facades'],
      },
      {
        filePath: 'src/hooks/workspaceStore/storeFacades.ts',
        requiredSubstrings: ['ActiveSpeciesData', 'WorkspaceRoute'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['verify:facades'],
      },
    ],
  },
  {
    id: 'IMP-306',
    title: 'The Last App Config Compat Shim Is Gone',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/app/ModuleHider.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/app/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["'../app/ModuleHider'"],
      },
      {
        filePath: 'src/app/README.md',
        requiredSubstrings: ['ModuleHider.ts'],
        forbiddenSubstrings: ['pedigreeAppConfig.ts'],
      },
    ],
  },
  {
    id: 'IMP-307',
    title: 'Import and Export Formats Are Separate Modules',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/app/ModuleHider.ts',
      'src/app/adminModuleReference.ts',
      'src/app/README.md',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      'src/components/__tests__/adminScreen.render.test.tsx',
      'src/domain/importers/registry.ts',
      'src/domain/importers/universalPedigreeImporter.ts',
      'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
      'docs/code-spaghetti-audit.md',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/moduleHiderIds.ts',
        requiredSubstrings: ["'herdboss'", "'evans-importer'", "'evans-export'"],
        rationale:
          'A coarse module re-added here would collapse the per-format switches again.',
      },
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ["id: 'herdboss'", "id: 'report-dto'"],
        rationale:
          'The Admin chart is a Record over AppModuleId, so every format module must stay described with its real hide effect.',
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['const EXPORTER_MODULE_IDS', 'const IMPORTER_MODULE_FLAGS'],
        rationale:
          'Every format card and every importer entry must resolve its owning module through these lists.',
      },
      {
        filePath: 'src/domain/importers/registry.ts',
        requiredSubstrings: ['EvansPedigreeImporter', 'UniversalPedigreeImporter'],
        rationale:
          'Two importers share one parser but stay separately registered, which is what lets each be hidden on its own.',
      },
      {
        filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
        requiredSubstrings: [
          "HIDDEN_MODULES.add('herdboss')",
          "HIDDEN_MODULES.add('evans-importer')",
        ],
        rationale:
          'The test is what proves a per-format flip reaches the hub and the importer selector.',
      },
    ],
  },
  {
    id: 'IMP-308',
    title: 'The Two Static Audits Are Preflight Steps, Not Pasted Text',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'prompts/preflight/uni/run/spaghetti-audit.md',
      'prompts/preflight/uni/run/memory-audit.md',
      'prompts/preflight/uni/run/read/spaghetti-audit-readme.md',
      'prompts/preflight/uni/run/read/memory-audit-readme.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/pf-launcher-uni-wiring.md',
      'prompts/preflight/uni/pf-launcher-uni-readme.md',
      'src/domain/promptsCatalog.ts',
      'src/domain/__tests__/promptsCatalog.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
        requiredSubstrings: ['"id": "spaghetti-audit"', '"id": "memory-audit"'],
        rationale:
          'The manifest is the single source of truth for the launcher: dropping either id removes the step from every generated file at once.',
      },
      {
        filePath: 'prompts/preflight/uni/run/spaghetti-audit.md',
        requiredSubstrings: ['Read-Only Lock', 'SPAGHETTI: FLAG', 'reports/spaghetti-audit.md'],
        rationale:
          'The lock line and the report path are the whole contract: without them the step starts editing source or writes nowhere reproducible.',
      },
      {
        filePath: 'prompts/preflight/uni/run/memory-audit.md',
        requiredSubstrings: ['Read-Only Lock', 'MEMORY: FLAG', 'reports/memory-audit.md'],
        rationale:
          'Same contract for the memory audit, plus its own triage wording so the two audits cannot overwrite each other\'s status line.',
      },
      {
        filePath: 'src/domain/promptsCatalog.ts',
        requiredSubstrings: ["'reports'"],
        rationale:
          'Audit output is not a prompt: without the exclusion the Prompts Directory lists reports as executable instructions and the inventory test fails.',
      },
    ],
  },
  {
    id: 'IMP-309',
    title: 'The Module Unit Has Its Own Page',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/components/ModuleReferenceScreen.tsx',
      'src/components/AdminScreen.tsx',
      'src/app/ModuleHider.ts',
      'src/app/adminModuleReference.ts',
      'src/hooks/workspaceStore/workspaceRoutes.ts',
      'src/App.tsx',
      'vite.config.ts',
      'scripts/chunk-cycle-allowlist.json',
      'scripts/chunk-budget.json',
      'src/domain/improvementRegistry.ts',
      'src/components/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/moduleHiderIds.ts',
        requiredSubstrings: ['modules: \'admin\'', '\'modules\','],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['dataHealthCheck|animalConflicts'],
      },
      {
        filePath: 'src/components/ModuleReferenceScreen.tsx',
        requiredSubstrings: ['buildAdminModuleChart', 'aria-controls', 'scrollIntoView'],
      },
      {
        filePath: 'src/components/AdminScreen.tsx',
        requiredSubstrings: ['onOpenModules', 'Module reference'],
      },
      {
        filePath: 'src/components/routes/modules.tsx',
        requiredSubstrings: ['ModuleReferenceScreen = lazyNamedRoute', "id: 'modules'"],
      },
    ],
  },
];
