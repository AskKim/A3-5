/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A run closes by getting its work onto `main`, not by offering the next
 * handoff. Unlanded commits are unfinished work, and the close-out line says so.
 * PART 2 — FOR AI / DEVELOPERS: IMP-338, allocated from `claims/IMP-338.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_338: ImprovementEntry = {
  id: 'IMP-338',
  claimToken: '645d23a0-8375-4519-b068-6e788982e57f',
  title: 'Land on Main Before Asking for the Next Handoff',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The close-out line kept ending with an offer to start another handoff, which read as if the run were finished while its work still had to be pushed and merged. The owner named the real prerequisite: before another handoff begins, everything from the current one goes onto `main` through the repo\u2019s own process, and that landing is what the agent should ask the owner for.',
  summary:
    'The turn-end rule now ends a run at the landing, not at the next feature. `AGENTS.md` \u00a78 requires the closing line to name the exact landing step \u2014 push the SHA, merge the branch \u2014 whenever the run produced commits, forbids offering, claiming or starting another handoff while this run is unlanded, and requires fetching `origin/main` to check rather than assume: a rejected push, an uncommitted merge or a branch main does not contain is reported as unlanded with the next step. `GEMINI.md` mirrors it at the plan layer: fetch `main`, confirm the previous run\u2019s work is in it (a merge commit counts), and claim nothing new until it is \u2014 a secondary handoff included, where parent and child are landed before either is released. No code changes: the gap was in the protocol that decides what the agent asks for, not in a gate.',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'src/domain/improvements/claims/IMP-338.json',
    'src/domain/improvements/entries/imp-338.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'Land the work before you ask for more',
        'a local commit, an unpushed branch or a green local gate run is',
        'Never offer, claim or start another handoff',
      ],
      rationale:
        'The closing line is the only place the owner sees what the run needs; if it offers more work while commits are unlanded, the run looks finished when it is not.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: [
        'Landing comes before the next claim',
        'no new plan is claimed until it is landed',
      ],
      rationale:
        'Claiming is how a new handoff starts, so the landing rule has to sit next to the claim rules rather than only in the turn-end formatting section.',
    },
  ],
  restorePlaybook: [
    'Finish the checks first, then push the run\u2019s commits to `main` (or merge the branch) through the repo\u2019s own process before writing the closing line.',
    'Fetch `origin/main` and confirm the commit or its merge is in history; if the push was rejected, fetch, merge, re-run the affected gates, and land the merge commit.',
    'Close with the landing step as `Need from you:` when it is not landed; offer the next handoff only once `origin/main` contains the work.',
  ],
};
