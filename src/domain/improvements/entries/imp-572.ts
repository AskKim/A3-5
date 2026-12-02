/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The import/export hub is now a composition shell over four section panels and two handler groups, and its markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-572, the `src/components/ImportExportHubScreen.tsx` slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-572.json`.
 *
 * Four render regions moved verbatim into `src/components/hub/`: the header, telemetry strip and
 * section jump bar (`HubHeader.tsx`), the sync and multi-device sub-unit (`HubSyncPanel.tsx`), the
 * system-backup section (`HubBackupPanel.tsx`) and the imports section with its dry-run inspector
 * and OCR scanner (`HubImportsPanel.tsx`). Two handler groups moved with them: the backup and
 * restore downloads/restores (`useHubBackupActions.ts`) and the delta import, directory sync and
 * exporter runner (`useHubImportActions.ts`). Each panel is wrapped in a fragment and keeps its own
 * guard, so the element tree is unchanged; the screen keeps every hook, state value, lock and ref
 * and passes them down as bindings. 2,823 → 739 lines.
 */
import type { ImprovementEntry } from '../types';

export const IMP_572: ImprovementEntry = {
  id: 'IMP-572',
  claimToken: '5f627e0d-55ff-4514-b55e-834856e5ee99',
  title: 'The Import/Export Hub Is A Composition Shell',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/ImportExportHubScreen.tsx',
    'src/components/hub/HubHeader.tsx',
    'src/components/hub/HubSyncPanel.tsx',
    'src/components/hub/HubBackupPanel.tsx',
    'src/components/hub/HubImportsPanel.tsx',
    'src/components/hub/useHubBackupActions.ts',
    'src/components/hub/useHubImportActions.ts',
    'src/components/__tests__/hubHeader.render.test.tsx',
    'src/components/__tests__/hubSyncPanel.render.test.tsx',
    'src/components/__tests__/hubBackupPanel.render.test.tsx',
    'src/components/__tests__/hubImportsPanel.render.test.tsx',
    'src/components/__tests__/useHubBackupActions.test.tsx',
    'src/components/__tests__/useHubImportActions.test.tsx',
    'src/components/__tests__/support/hubFixture.tsx',
    'src/components/__tests__/support/hubSectionTypes.ts',
    'src/components/README.md',
    'src/domain/improvements/entries/imp-572.ts',
    'src/domain/improvements/prose/imp-572.ts',
    'src/domain/improvements/claims/IMP-572.json',
  ],
  invariants: [
    {
      filePath: 'src/components/hub/HubHeader.tsx',
      requiredSubstrings: ['export function HubHeader(', 'Offline-First Local Ownership', 'aria-selected={active}'],
      forbiddenSubstrings: ["from '../ImportExportHubScreen'"],
    },
    {
      filePath: 'src/components/hub/HubSyncPanel.tsx',
      requiredSubstrings: ['export function HubSyncPanel(', 'Sync Local Shared Folder', 'Keep all applied'],
      forbiddenSubstrings: ["from '../ImportExportHubScreen'"],
    },
    {
      filePath: 'src/components/hub/HubBackupPanel.tsx',
      requiredSubstrings: ['export function HubBackupPanel(', 'UnifiedBackupVaultPanel'],
      forbiddenSubstrings: ["from '../ImportExportHubScreen'"],
    },
    {
      filePath: 'src/components/hub/HubImportsPanel.tsx',
      requiredSubstrings: ['export function HubImportsPanel(', '<PedigreeOcrScannerPanel', 'ExternalImporterPanel'],
      forbiddenSubstrings: ["from '../ImportExportHubScreen'"],
    },
    {
      filePath: 'src/components/hub/useHubBackupActions.ts',
      requiredSubstrings: ['export function useHubBackupActions(', 'archiveExportLock.runLocked', 'pedigree-full-backup-'],
      forbiddenSubstrings: ["from '../ImportExportHubScreen'"],
    },
    {
      filePath: 'src/components/hub/useHubImportActions.ts',
      requiredSubstrings: ['export function useHubImportActions(', 'parseDeltaFileTextAsync'],
      forbiddenSubstrings: ["from '../ImportExportHubScreen'"],
    },
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: [
        "from './hub/HubHeader'",
        "from './hub/HubSyncPanel'",
        "from './hub/HubBackupPanel'",
        "from './hub/HubImportsPanel'",
        "from './hub/useHubBackupActions'",
        "from './hub/useHubImportActions'",
      ],
      forbiddenSubstrings: ['Offline-First Local Ownership'],
    },
  ],
};
