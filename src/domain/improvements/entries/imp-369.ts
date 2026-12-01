/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The release sweep and the agent rules were a Google Doc and a prompt file, so
 * reading either meant leaving the app. Both are now pages in Admin that ship with the Admin chunk and
 * disappear with it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-369. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_369: ImprovementEntry = {
  id: 'IMP-369',
  claimToken: '6187399c-1223-4248-a767-760e61162e33',
  title: 'The Operator Documents Are Readable Inside Admin',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  files: [
    'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
    'src/app/adminDocs/AGENT_EXPECTATIONS.md',
    'src/components/AdminScreen.tsx',
    'src/components/__tests__/adminScreen.render.test.tsx',
    'src/components/README.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/AdminScreen.tsx',
      requiredSubstrings: ['PRE_RELEASE_VERIFICATION_MARKDOWN', 'AGENT_EXPECTATIONS_MARKDOWN', '?raw'],
      rationale:
        'The `?raw` imports are what keep the prose in the Admin chunk; a route or a lazy import would move it into a chunk that loads without the module.',
    },
    {
      filePath: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
      requiredSubstrings: ['## Phase 1', '## Phase 5', 'Legacy browser'],
      rationale:
        'The five phases and the legacy matrix are the document; a partial conversion would read as a different procedure.',
    },
  ],
};
