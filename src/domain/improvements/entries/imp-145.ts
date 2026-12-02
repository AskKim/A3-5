/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port.
 * PART 2 — FOR AI / DEVELOPERS: IMP-145, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-145.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_145: ImprovementEntry = {
  id: 'IMP-145',
  title: 'Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'scripts/audit-layers.ts',
    'scripts/ui-storage-coupling-budget.json',
    'scripts/layer-allowlist.json',
    'src/app/ports/installPrompt.tsx',
    'src/components/PWAInstallButton.tsx',
    'src/components/DeviceCapabilityCard.tsx',
    'src/components/UnifiedBackupVaultPanel.tsx',
    'src/components/BarnSchedulerGantt.tsx',
    'src/components/CloudAppFolderSyncPanel.tsx',
    'src/components/HealthReferencePanel.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/WipedStorageRecoveryModal.tsx',
    'src/components/__tests__/pwaInstallPort.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'scripts/audit-layers.ts',
      requiredSubstrings: ['ui-storage-coupling-budget.json'],
      rationale:
        'The burn-down ledger must stay wired into the layer audit; unwiring it would let component coupling creep back unmeasured.',
    },
    {
      filePath: 'src/components/PWAInstallButton.tsx',
      requiredSubstrings: ['useInstallPromptPort'],
      rationale:
        'The install button must consume the @app port rather than importing the storage layer directly.',
    },
  ],
};
