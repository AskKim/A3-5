/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Splitting a large handoff into a secondary one no longer lets the parent go
 * free: the same chat keeps the parent and the child claimed together.
 * PART 2 — FOR AI / DEVELOPERS: IMP-335, allocated from `claims/IMP-335.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_335: ImprovementEntry = {
  id: 'IMP-335',
  claimToken: '2ac1a426-3984-4975-bd01-2d04e86be92c',
  title: 'Hold a Parent Handoff and Its Secondary Plans Together',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Claims fixed the case where nobody had reserved a plan, but not the case where one chat splits a large project into a second handoff: the parent could be released or go quiet while its child was still open, so another chat could pick the same project up and collide with work already in flight. The owner asked that a chat which starts a secondary handoff keeps claiming the parent and the new file.',
  summary:
    'A child claim now carries `parent`, and the pair is enforced rather than remembered. `npm run plans:claim -- claim --plan handoff-child --mine <label> --parent handoff-parent` claims or re-affirms the parent for the same label before writing the child, and refuses when the parent belongs to another label. `touch` on the child refreshes both heartbeats, so a long child run cannot make the parent look abandoned; `release` on a parent with live children is refused, and `--with-children` releases the pair in one step. `verify:plans` checks every child claim against the parent\u2019s claim and file: unclaimed, held by another label, finished, quiet, or part of a parent cycle each fail with the exact fix. The pure rule lives in `childClaimProblem`, so the tests cover the four refusals without touching the filesystem. Dogfooded on two throwaway plans: `held=6` while both were held, the parent release was refused, touching the child moved the parent\u2019s heartbeat, deleting the parent claim failed the gate with both messages, and `--with-children` cleared the pair.',
  files: [
    'src/domain/planClaims.ts',
    'src/domain/__tests__/planClaims.test.ts',
    'scripts/plan-claim.ts',
    'scripts/verify-plans.ts',
    'docs/plans/claims/README.md',
    'GEMINI.md',
    'src/domain/improvements/claims/IMP-335.json',
    'src/domain/improvements/entries/imp-335.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/planClaims.ts',
      requiredSubstrings: [
        'export const PLAN_NAME',
        'export function childClaimProblem(',
        'one chat holds a parent and its secondary plans',
      ],
      rationale:
        'The one rule that makes a split safe is that the parent stays held by the same chat; putting it in the same pure module as the quiet window keeps the CLI and the gate from inventing two versions of it.',
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ['--parent', 'refreshed with its child', '--with-children'],
      rationale:
        'Claiming, touching and releasing the pair are three different moments where the link can be lost; each one is handled by the command the agent already runs.',
    },
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: ['childClaimProblem({', 'are in a parent cycle'],
      rationale:
        'A parent that reads free while its child is open is exactly the collision this closes, so the gate has to check the link on every run instead of trusting the claim command.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['--parent handoff-<parent>', '--with-children'],
      rationale:
        'An agent that splits a plan without the parent flag leaves a child whose parent reads free; the protocol has to name the flag where the split is described.',
    },
  ],
  restorePlaybook: [
    'When a project needs a second file, claim the child with `--parent handoff-parent`; the command claims or re-affirms the parent for the same label and prints both.',
    'Run `touch` on the child, not only on the parent: it refreshes both heartbeats, which is what keeps the pair live through a long child run.',
    'Release the child when it finishes; release a parent only with `--with-children`, which takes the pair down together.',
    'If `verify:plans` reports a child whose parent is quiet, touch the child rather than the parent — one command fixes both.',
  ],
};
