/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Alpha 3 Modularity Remediation: Full Utils Decoupling, IPlatformBridge Context DI, iOS SQLite Backing Seam & Boundary Guardrails.
 * PART 2 — FOR AI / DEVELOPERS: IMP-069, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-069.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_069: ImprovementEntry = {
  id: 'IMP-069',
  title: 'Alpha 3 Modularity Remediation: Full Utils Decoupling, IPlatformBridge Context DI, iOS SQLite Backing Seam & Boundary Guardrails',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/index.css',
    'src/utils/lazyRoute.tsx',
    'src/utils/webFileActions.ts',
    'src/utils/webPdfActions.ts',
    'src/utils/googleCalendarClient.ts',
    'src/app/PlatformBridgeContext.tsx',
    'src/app/pedigreePdfActions.ts',
    'src/app/pedigreeCalendarClient.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/engine/bridge/platformBridge.interface.ts',
    'src/native/pedigreeBridge.ts',
    'src/storage/storageProtection.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/App.tsx',
    'src/components/CrashErrorBoundary.tsx',
    'src/components/HealthReferencePanel.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/PrintPreviewModal.tsx',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/components/DevelopmentScreen.tsx',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/app/PlatformBridgeContext.tsx',
      requiredSubstrings: ['PlatformBridgeProvider', 'usePlatformBridge'],
    },
    {
      filePath: 'src/utils/webFileActions.ts',
      requiredSubstrings: ['configureWebFileBridge', 'NativeExportBridge'],
      forbiddenSubstrings: ['pedigreeBridge'],
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: [
        'initializePedigreeRuntimeDefaults',
        'createPedigreeDomainStorageAdapter',
        'NativeBridgeStorageAdapter',
      ],
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ['backingStore?: IStorageAdapter'],
    },
  ],
};
