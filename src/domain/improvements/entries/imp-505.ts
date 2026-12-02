/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A bridge failure is finally visible — the engine ring reports into the crash
 * log, and the dev panel reads both rings instead of only the native one.
 * PART 2 — FOR AI / DEVELOPERS: IMP-505, row 1 of `handoff-error-reporting`. Allocated from
 * `claims/IMP-505.json` (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_505: ImprovementEntry = {
  id: 'IMP-505',
  claimToken: '107daafd-bcbd-4b19-a78e-998b0a7cae48',
  title: 'The Bridge Diagnostics Channel Reaches A Reader',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/bridge/platformBridge.ts',
    'src/native/pedigreeBridge.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/app/__tests__/bridgeDiagnosticDelivery.test.ts',
    'docs/plans/handoff-error-reporting.yaml',
    'src/domain/improvements/claims/IMP-505.json',
    'src/domain/improvements/entries/imp-505.ts',
    'src/domain/improvements/prose/imp-505.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/bridge/platformBridge.ts',
      requiredSubstrings: ['public getDiagnosticEvents()', 'public onDiagnostic(', 'private emitDiagnostic('],
    },
    {
      filePath: 'src/native/pedigreeBridge.ts',
      requiredSubstrings: ['const engineEvents = baseBridge?.getDiagnosticEvents?.() ?? [];', 'unsubscribeEngine'],
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ['bridgeDiagnosticsUnsubscribe', "category: 'runtime'"],
    },
    {
      filePath: 'src/app/__tests__/bridgeDiagnosticDelivery.test.ts',
      requiredSubstrings: [
        'forwards a bridge diagnostic into the crash log through the production adapter',
        'keeps recording when a listener throws',
      ],
    },
  ],
};
