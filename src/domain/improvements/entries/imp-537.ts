/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The documentation check now notices when a file points at a wiring-guide section that no longer exists, or a README links the guide somewhere that does not open.
 * PART 2 — FOR AI / DEVELOPERS: IMP-537, the seventh audit:docs check over docs/WIRING_GUIDE.md references.
 */

import type { ImprovementEntry } from '../types';

export const IMP_537: ImprovementEntry = {
  id: 'IMP-537',
  claimToken: '881bc720-efcf-4fab-bdf1-fcd11a924c49',
  title: 'The Wiring Guide Cannot Drift Silently',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  topic: 'gate-chain',
  files: [
    'scripts/audit-docs.ts',
    'scripts/README.md',
    'docs/WIRING_GUIDE.md',
    'src/app/pedigreeAppWiring.ts',
    'src/domain/improvements/claims/IMP-537.json',
    'src/domain/improvements/entries/imp-537.ts',
    'src/domain/improvements/prose/imp-537.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'scripts/audit-docs.ts',
      requiredSubstrings: [
        'Seven read-only checks',
        'wiring-guide references',
        'which ${WIRING_GUIDE} does not define',
        'has no such heading',
      ],
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['`Wiring:` head pointer naming a section', 'does not resolve'],
    },
  ],
};
