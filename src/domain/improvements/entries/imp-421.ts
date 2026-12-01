/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The owner's to-do list had no way to say "shipped without this".
 * Ticking a row claims work that was never done, and deleting it loses the job for the next
 * version, so the release was stuck behind a list nobody intended to work through. A waiver
 * now says which version goes without the row and which version still owes it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-421, allocated from `claims/IMP-421.json` (claimToken below).
 *
 * `HUMAN_REGISTER_BYPASS` names one pin and the version after it; `HUMAN_REGISTER_BYPASSED_ROW_IDS`
 * is the tickable rows minus its `except` list, so a row is either in the queue or waived for this
 * pin and never both. The page keeps every card and only gains a badge, `verify:human-register`
 * refuses a waiver that names no next version, an `except` id that is not a tickable row, or a waiver
 * that covers the whole queue, and the Alpha 3 milestone still says no module passed human-level
 * testing — it now adds that the check was waived for this pin, carried to `0.1.0-alpha.4`, and that
 * the dispatch passes `allow_unacked` to power the same waiver. The release press itself is never
 * waived, because no agent can press it (`AGENTS.md` §11).
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_421: ImprovementEntry = {
  id: 'IMP-421',
  claimToken: '766093f5-82b7-489d-9a67-647a0e8da9b2',
  title: 'A Waived Owner Row Is Carried, Not Deleted',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/domain/humanAttentionRegister.ts',
    'src/components/HumanAttentionRegisterPage.tsx',
    'src/components/__tests__/humanAttentionRegisterPage.render.test.tsx',
    'scripts/verify-human-register.ts',
    'src/domain/milestones.ts',
    'src/domain/__tests__/milestones.test.ts',
    'docs/plans/handoff-v3-pin-readiness.yaml',
  ],
  invariants: [
    {
      filePath: 'src/domain/humanAttentionRegister.ts',
      requiredSubstrings: [
        "carriedTo: '0.1.0-alpha.4'",
        "except: Object.freeze(['release-dispatch'])",
        'HUMAN_REGISTER_BYPASSED_ROW_IDS',
      ],
      rationale:
        'A waiver must keep the rows and name the version that still owes them. Dropping `carriedTo` turns the waiver into a deletion, and dropping `except` waives the one press only the owner can make — the queue then reads empty while nothing shipped.',
    },
    {
      filePath: 'scripts/verify-human-register.ts',
      requiredSubstrings: ['waived for', 'Bypass: except names'],
      rationale:
        'The gate counts the waived rows and refuses an `except` id that is not a tickable row, so a typo cannot silently waive nothing. Without it a stale waiver keeps a red page green after the rows it names have been renamed.',
    },
    {
      filePath: 'src/domain/milestones.ts',
      requiredSubstrings: ['waived for this pin', 'allow_unacked'],
      rationale:
        'The release list must say human testing was waived rather than passed, and name the dispatch setting that powers the waiver. Without both lines the milestone reads as human-tested when no person ever opened a module.',
    },
  ],
};
