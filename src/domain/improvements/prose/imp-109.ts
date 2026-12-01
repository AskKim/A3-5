/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-109, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_109: ImprovementProse = {
  summary: 'The handoff now states its own execution policy: a milestone is not a turn boundary and not a stopping point, and gates, registry entries and commits are batched to the end of the run (IMP-303 tightened this from the earlier per-milestone checkpoint). After a checkpoint the run continues straight into the next milestone with no confirmation and no hand-back, and it ends only when the remaining list is empty or the run budget is exhausted — at which point the stop is reported as budget, with what landed and what remains. Missing tooling for a later milestone (coverage provider, jsdom harness, SDK) is added when needed and reported as a limitation instead of ending the run early. The resume prompt carries the same rule in an *Execution Continuity* section, and its “work remains ongoing” branch now says to continue rather than stop, with PRM-004 enforcing the phrase so the rule cannot be quietly dropped.',
  userIntent: 'A handoff run asked to go milestone to milestone stopped after each green verification instead of continuing, because the closure ritual read like the end of the work.',
  restorePlaybook: [
    'A milestone is a progress note, not a stop: start the next milestone in the same run, and batch gates, registry entries and the commit to the end.',
    'Only an empty remaining list or an exhausted budget ends a handoff run; report budget stops as budget, with what landed.',
  ],
};
