/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ratchet is closed: the update manager and the install button now have no
 * dark line left, the provenance leftovers are written down with the reason each cannot be reached,
 * and the coverage floors moved up to what the suite actually measures.
 * PART 2 — FOR AI / DEVELOPERS: IMP-573, the closing slice of the coverage ratchet.
 */

import type { ImprovementEntry } from '../types';

export const IMP_573: ImprovementEntry = {
  id: 'IMP-573',
  claimToken: 'ffffad9a-41cc-413d-9c51-29564d4b3315',
  title: 'The Coverage Ratchet Closes: Nothing Left Dark Without A Reason',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/__tests__/pwaUpdateFinalSeams.test.ts',
    'src/storage/__tests__/pwaUpdateRemainder.test.ts',
    'src/components/__tests__/pwaInstallDialog.render.test.tsx',
    'src/domain/__tests__/geneticsEngineFinalArms.test.ts',
    'docs/agent/COVERAGE_DARK_LINES.md',
    'vitest.config.ts',
    'src/domain/improvements/claims/IMP-573.json',
    'src/domain/improvements/entries/imp-573.ts',
    'src/domain/improvements/prose/imp-573.ts',
    'docs/plans/handoff-coverage-close.yaml',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/pwaUpdateManager.ts',
      requiredSubstrings: ['export async function checkForPwaUpdateNow', 'export function initPwaUpdater'],
    },
    {
      filePath: 'docs/agent/COVERAGE_DARK_LINES.md',
      requiredSubstrings: ['Unreachable by design', 'inferHiddenAlleles` only fills an unknown slot'],
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['measured value − 1 point', "'src/storage/**': { statements: 89"],
    },
    {
      filePath: 'src/storage/__tests__/pwaUpdateFinalSeams.test.ts',
      requiredSubstrings: [
        'answers unavailable instead of throwing when the registration update rejects',
        'stores no registration and stays quiet when onRegisteredSW gets no registration',
      ],
    },
  ],
};
