/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The claim-protocol plan had two checkpoints left when the owner moved them to
 * the V4 list instead of finishing them before the Alpha 3 tag. Their content now lives on that list,
 * so the plan file could be deleted without dropping the work it described.
 * PART 2 — FOR AI / DEVELOPERS: IMP-371, allocated from `claims/IMP-371.json` (claimToken below) after
 * another chat took IMP-347 between this claim and the merge. Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-part-0N.ts` file. Roadmap copy only — no
 * script, gate or runtime behaviour changed.
 */

import type { ImprovementEntry } from '../types';

export const IMP_371: ImprovementEntry = {
  id: 'IMP-371',
  claimToken: '8e591ccf-7651-4bf1-b2c6-6f64ee54e896',
  title: 'The Claim-Protocol Remainder Moves To The V4 List',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Two checkpoints were still open in `handoff-claim-protocol` when the Alpha 3 pin reached its tag row: CP3 (a command that proves a commit is on `origin/main`) and CP4 (parent-chain, duplicate-topic, instruction invariants and the archived old prompt). The owner chose to stop staging them as release-blocking plan rows and put that content on the V4 list, where it is scheduled work instead of a handoff waiting on a window that had already closed.',
  summary:
    'CP3 folds into the existing V4 `handoff-landing-check` item: `npm run verify:landed -- <sha>…` fetches and asserts each sha is an ancestor of `origin/main` (or `origin/release` under `--branch release`), prints the one push or merge line on failure, and the `AGENTS.md` §8 landing bullet points at it instead of describing the judgement in prose; the old `handoff:land` conflict-marker and stale-render checks stay in the same item. CP4 becomes the new `claim-relationships` item: the parent chain walked by `touch` and `release --with-children` (or a stated max depth 1 the gate enforces), a duplicate-topic claim refused until `--parent` or `--duplicate-of` links it, `requiredSubstrings` invariants over the `AGENTS.md` §7–§8 close-out and `GEMINI.md` claim rules, and `prompts/master_system_prompt_old_v4.md` archived under `prompts/archive/` with `Complete: [Task Name]` rejected everywhere else under `prompts/`. The V4 summary names both, `milestones.test.ts` pins the new id, the target release and the two task-specific words, and `handoff-claim-protocol.yaml` is deleted with its claim released because every row is now either landed (IMP-346) or on the V4 list.',
  files: [
    'src/domain/milestones.ts',
    'src/domain/__tests__/milestones.test.ts',
    'docs/plans/handoff-claim-protocol.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/milestones.ts',
      requiredSubstrings: ['claim-relationships', 'handoff-landing-check', 'verify:landed'],
      rationale:
        'The item id is where CP4 is scheduled, and `verify:landed` is where CP3 lives; dropping either deletes work that no longer exists in any plan file.',
    },
    {
      filePath: 'src/domain/__tests__/milestones.test.ts',
      requiredSubstrings: ['claim-relationships', 'verify:landed'],
      rationale:
        'A deleted plan is only safe to delete while a test reads the list that inherited its rows; without this the remainder can vanish in a refactor unnoticed.',
    },
  ],
  restorePlaybook: [
    'Keep both remainders at `0.1.0-alpha.4`: neither changes anything a user sees, and the Alpha 3 line had already been pinned.',
    'Keep each row specific — a command that checks `origin/main` ancestry, a parent chain the gate can follow — because a vague roadmap row cannot be scheduled or verified.',
    'When either lands, follow `supersededBy` rather than deleting the item; this list is the only record of why the handoff was retired rather than finished.',
  ],
};
