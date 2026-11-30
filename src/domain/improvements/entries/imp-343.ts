/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The registry review that ranked this project's next tooling moves produced two
 * that belong in the next cycle, not in a release that is one row from its tag: claim safety (a prune
 * that can delete a live reservation, and a claim race across chats) and a handoff landing check. They
 * now live on the V4 list, so they are scheduled work rather than advice in a chat transcript.
 * PART 2 — FOR AI / DEVELOPERS: IMP-343. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file. Roadmap copy only — no script or runtime behaviour
 * changed, and the Alpha 3 pin is untouched.
 */

import type { ImprovementEntry } from '../types';

export const IMP_343: ImprovementEntry = {
  id: 'IMP-343',
  claimToken: 'c4968627-68cd-4087-9b2b-237d4a943153',
  title: 'V4 List Schedules Claim Safety And A Handoff Landing Check',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  userIntent:
    'A review of this project\u2019s follow-ups found two that should be done immediately after the Alpha 3 tag: registry claim safety (prune deletes a claim by number, so a live reservation below the newest id can vanish; `claim` only sees claims that were already pushed) and a handoff landing check (conflict markers reached a commit once, and the landing rule lives only in prose). Both are tooling, so they were added to the V4 list instead of to a release whose constraints are release-copy truth and verification only.',
  summary:
    '`ALPHA_4_MILESTONES` gains `claim-safety` and `handoff-landing-check`, each with a `0.1.0-alpha.4` target, a description naming the mechanism it changes and a note that it is next-cycle work; the V4 summary names both, and `milestones.test.ts` pins the ids, the target release and the two task-specific words. It also records why claim safety mattered here: the Alpha 3 pin needed seven re-syncs and four id renumbers because a claim is only visible once pushed, and this run\u2019s own allocation skipped 342 because another chat already held it.',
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
  restorePlaybook: [
    'Keep both items at `0.1.0-alpha.4`: the Alpha 3 pin is release-copy truth and verification only, and neither item changes anything a user sees.',
    'Keep the descriptions specific — claim pruning by token and a command that checks conflict markers, renders and `origin/main` — because a vague roadmap row ("improve the registry") cannot be scheduled or verified.',
    'When either lands, follow `supersededBy` rather than deleting the row: the V4 record is how the next cycle remembers why the tooling moved.',
  ],
  rejected:
    'Adding either item to the Alpha 3 tag: the pin is one row from done, its constraints forbid new work, and its numbers must come from gates run on the tag commit — so landing tooling now would invalidate the verified tree to ship something no user can see. A new planning document was rejected too: the milestone registry is already where the V3 triage shelved work, and a second list would drift from it.',
};
