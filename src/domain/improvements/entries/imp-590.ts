/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A cloud permissions error used to be read as "storage full", which paused
 * sync and scheduled backup pruning; a peer message from an unknown protocol version was applied as
 * if it were this version; and a mistyped pairing code reported a JavaScript JSON error.
 * PART 2 — FOR AI / DEVELOPERS: IMP-590, three narrow validation fixes on the networking surface.
 */
import type { ImprovementEntry } from '../types';

export const IMP_590: ImprovementEntry = {
  id: 'IMP-590',
  claimToken: '4ed2ae3b-be85-4ee2-b37c-e0c8a31f38ef',
  title: 'Cloud Quota Errors Are Quota Phrases And Peer Messages Must Speak A Known Version',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/cloudAppFolderSync.ts',
    'src/engine/primitives/genericSync.ts',
    'src/domain/p2pSyncProtocol.ts',
    'src/domain/__tests__/cloudHttpQuotaHintNarrowing.test.ts',
    'src/domain/__tests__/p2pWireKindAndTokenErrors.test.ts',
    'src/domain/improvements/claims/IMP-590.json',
    'src/domain/improvements/entries/imp-590.ts',
    'src/domain/improvements/prose/imp-590.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/cloudAppFolderSync.ts',
      requiredSubstrings: [
        "bodyLower.includes('storage space')",
        "bodyLower.includes('out of space')",
      ],
    },
    {
      filePath: 'src/engine/primitives/genericSync.ts',
      requiredSubstrings: ['options.deltaKinds.includes(parsed.kind)', 'invalidCodeMessage'],
    },
    {
      filePath: 'src/domain/p2pSyncProtocol.ts',
      requiredSubstrings: ['deltaKinds: [PEDIGREE_P2P_DELTA_KIND]'],
    },
    {
      filePath: 'src/domain/__tests__/cloudHttpQuotaHintNarrowing.test.ts',
      requiredSubstrings: [
        'does not treat "workspace" or "namespace" as a storage-quota failure',
        'keeps the deliberate write fallback',
      ],
    },
    {
      filePath: 'src/domain/__tests__/p2pWireKindAndTokenErrors.test.ts',
      requiredSubstrings: [
        'refuses a delta from a protocol version it does not speak',
        'reports the pairing-code message instead of a JSON syntax error',
      ],
    },
  ],
};
