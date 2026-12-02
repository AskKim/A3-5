/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last four slices of the error-logging clean-up. A failed save, an
 * unreadable import entry, a sync checkpoint that could not be read and a bridge or reminder that
 * gave up silently now each leave a record — and a test that produces the failure.
 * PART 2 — FOR AI / DEVELOPERS: IMP-481, rows 5-8 of `handoff-error-logging`. Allocated from
 * `claims/IMP-481.json` (claimToken below). Registered through the generated `./index.ts`; do not
 * move this entry into a `registry-0N.ts` part file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_481: ImprovementEntry = {
  id: 'IMP-481',
  claimToken: '2bab73ca-9ab7-4e14-b5b1-4f6b3588765e',
  title: 'A Failed Save, Unreadable Import, Lost Read And Silent Bridge Say So',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/persistenceFailureReporting.test.tsx',
    'src/domain/importers/herdBossImporter.ts',
    'src/domain/__tests__/herdBossImporter.test.ts',
    'src/storage/localSyncChannels.ts',
    'src/storage/opfsStorage.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/storage/storageProtection.ts',
    'src/engine/storage/opfsStream.ts',
    'src/hooks/useLastRouteMemory.ts',
    'src/storage/weatherForecast.ts',
    'src/storage/__tests__/silentReadFailures.test.ts',
    'src/engine/bridge/platformBridge.ts',
    'src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts',
    'src/native/pedigreeBridge.ts',
    'src/native/pedigreeBridge.test.ts',
    'src/storage/reminderScheduler.ts',
    'src/storage/__tests__/reminderScheduler.test.ts',
    'src/app/ports/incomingFile.tsx',
    'src/app/ports/__tests__/incomingFilePort.test.ts',
    'docs/agent/SILENT_CATCH_REASONS.md',
    'src/domain/improvements/claims/IMP-481.json',
    'src/domain/improvements/entries/imp-481.ts',
    'src/domain/improvements/prose/imp-481.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'Device storage is full while trying to',
        'Could not ${actionLabel}',
        'Non-blocking safeguard',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/persistenceFailureReporting.test.tsx',
      requiredSubstrings: [
        'Device storage is full while trying to',
        'keeps the local write when the background cloud scheduler throws',
      ],
    },
    {
      filePath: 'src/domain/importers/herdBossNormalization.ts',
      requiredSubstrings: ['onParseError'],
    },
    {
      filePath: 'src/domain/importers/herdBossTables.ts',
      requiredSubstrings: ['entries could not be read', 'Every other entry was still imported'],
    },
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: [
        'Sync checkpoint could not be read',
        'Saved sync folder handle could not be read',
      ],
    },
    {
      filePath: 'src/storage/opfsStorage.ts',
      requiredSubstrings: ['Saved OPFS vault backup could not be read'],
    },
    {
      filePath: 'src/engine/storage/opfsStream.ts',
      requiredSubstrings: ['onReadError'],
    },
    {
      filePath: 'src/engine/bridge/platformBridge.ts',
      requiredSubstrings: [
        'OPEN_EXTERNAL_URL_FAILED',
        'ANDROID_BRIDGE_POST_FAILED',
        'HOST_TEARDOWN_FAILED',
      ],
    },
    {
      filePath: 'src/native/pedigreeBridge.ts',
      requiredSubstrings: ['INCOMING_FILE_LISTENER_FAILED'],
    },
    {
      filePath: 'src/storage/reminderScheduler.ts',
      requiredSubstrings: ['A due reminder could not be shown'],
    },
    {
      filePath: 'src/app/ports/incomingFile.tsx',
      requiredSubstrings: ['could not be decoded and was dropped'],
    },
  ],
};
