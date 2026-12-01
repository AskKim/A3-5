/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The registry review that ranked this project's next tooling moves produced two
 * that belong in the next cycle, not in a release that is one row from its tag: claim safety (a prune
 * that can delete a live reservation, and a claim race across chats) and a handoff landing check. They
 * now live on the V4 list, so they are scheduled work rather than advice in a chat transcript.
 * PART 2 — FOR AI / DEVELOPERS: IMP-345. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file. Roadmap copy only — no script or runtime behaviour
 * changed, and the Alpha 3 pin is untouched.
 */

import type { ImprovementEntry } from '../types';

export const IMP_345: ImprovementEntry = {
  id: 'IMP-345',
  claimToken: '8ddc4bf7-591d-41ea-b4f6-864f9771034f',
  title: 'V4 List Schedules Claim Safety And A Handoff Landing Check',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  files: [
    'src/domain/milestones.ts',
    'src/domain/__tests__/milestones.test.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/milestones.ts',
      requiredSubstrings: ['claim-safety', 'handoff-landing-check', '0.1.0-alpha.4'],
      rationale:
        'The two items and their target release are the whole change: dropping either id removes scheduled work, and a target other than Alpha 4 would silently promote tooling into the release that is already pinned.',
    },
    {
      filePath: 'src/domain/__tests__/milestones.test.ts',
      requiredSubstrings: ['claim-safety', 'handoff-landing-check'],
      rationale:
        'The V4 record is only preserved if a test reads it; without this the two items can vanish in a refactor and nobody notices until the friction returns.',
    },
  ],
  rejected:
    'Adding either item to the Alpha 3 tag: the pin is one row from done, its constraints forbid new work, and its numbers must come from gates run on the tag commit — so landing tooling now would invalidate the verified tree to ship something no user can see. A new planning document was rejected too: the milestone registry is already where the V3 triage shelved work, and a second list would drift from it.',
};
