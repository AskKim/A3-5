/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Close the Component→Storage Coupling Ledger at Zero.
 * PART 2 — FOR AI / DEVELOPERS: IMP-156, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-156.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_156: ImprovementEntry = {
  id: 'IMP-156',
  title: 'Close the Component→Storage Coupling Ledger at Zero',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/app/ports/storageProtection.ts',
    'src/app/ports/localSyncChannels.ts',
    'src/app/ports/offThreadWorkerClient.ts',
    'src/app/ports/opfsStorage.ts',
    'src/app/ports/deviceCapabilityDetector.ts',
    'src/app/ports/backgroundFreezeCoordinator.ts',
    'src/app/ports/pwaUpdateManager.ts',
    'src/app/ports/storageProbes.ts',
    'src/app/ports/photoHydration.ts',
    'src/app/ports/weatherForecast.ts',
    'src/app/ports/vetDocsFolder.ts',
    'src/app/ports/feedTagOcr.ts',
    'src/app/ports/pedigreeOcrScanner.ts',
    'src/app/ports/passphraseCrypto.ts',
    'src/app/ports/p2pLanChannel.ts',
    'src/app/ports/webSqliteMaintenance.ts',
    'src/components/DevelopmentScreen.tsx',
    'src/components/ImportExportHubScreen.tsx',
    'scripts/ui-storage-coupling-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'scripts/ui-storage-coupling-budget.json',
      requiredSubstrings: ['[]'],
      rationale:
        'The ledger is a ratchet: an empty array is the finished state, and any new edge belongs in an @app port instead.',
    },
    {
      filePath: 'src/components/DevelopmentScreen.tsx',
      requiredSubstrings: ['../app/ports/'],
      rationale:
        'The developer console reads storage, OPFS, worker and PWA state through ports, so it renders in tests without the storage layer.',
    },
  ],
};
