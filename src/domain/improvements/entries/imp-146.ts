/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions.
 * PART 2 — FOR AI / DEVELOPERS: IMP-146, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-146.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_146: ImprovementEntry = {
  id: 'IMP-146',
  title: 'Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/domain/__tests__/modelsNormalizers.test.ts',
    'src/domain/__tests__/crmReportsAndBackupSanitization.test.ts',
    'src/components/__tests__/clientCrm.render.test.tsx',
    'src/components/__tests__/screensSmoke.render.test.tsx',
    'src/components/__tests__/printPreview.render.test.tsx',
    'src/hooks/__tests__/workspaceStoreActions.test.tsx',
    'src/engine/storage/__tests__/lanWebRtcTransport.test.ts',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', 'src/domain/**', 'src/components/**', 'src/hooks/**'],
      rationale:
        'Global floors plus per-area floors are what stop a new untested screen from riding on the tested domain layer; a missing area floor reopens that trade.',
    },
    {
      filePath: 'src/components/__tests__/screensSmoke.render.test.tsx',
      requiredSubstrings: ['HerdScreen', 'SpeciesDashboardScreen', 'EconomicsLedgerScreen', 'BreedingScreen', 'PedigreeScreen'],
      rationale:
        'These five screens carried the bulk of the zero-coverage statements; a mount that silently disappears would take thousands of statements back to unexecuted.',
    },
  ],
};
