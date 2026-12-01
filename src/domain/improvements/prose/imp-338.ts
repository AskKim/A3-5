/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-338, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_338: ImprovementProse = {
  summary: 'The turn-end rule now ends a run at the landing, not at the next feature. `AGENTS.md` §8 requires the closing line to name the exact landing step — push the SHA, merge the branch — whenever the run produced commits, forbids offering, claiming or starting another handoff while this run is unlanded, and requires fetching `origin/main` to check rather than assume: a rejected push, an uncommitted merge or a branch main does not contain is reported as unlanded with the next step. `GEMINI.md` mirrors it at the plan layer: fetch `main`, confirm the previous run’s work is in it (a merge commit counts), and claim nothing new until it is — a secondary handoff included, where parent and child are landed before either is released. No code changes: the gap was in the protocol that decides what the agent asks for, not in a gate.',
  userIntent: 'The close-out line kept ending with an offer to start another handoff, which read as if the run were finished while its work still had to be pushed and merged. The owner named the real prerequisite: before another handoff begins, everything from the current one goes onto `main` through the repo’s own process, and that landing is what the agent should ask the owner for.',
  restorePlaybook: [
    'Finish the checks first, then push the run’s commits to `main` (or merge the branch) through the repo’s own process before writing the closing line.',
    'Fetch `origin/main` and confirm the commit or its merge is in history; if the push was rejected, fetch, merge, re-run the affected gates, and land the merge commit.',
    'Close with the landing step as `Need from you:` when it is not landed; offer the next handoff only once `origin/main` contains the work.',
  ],
};
