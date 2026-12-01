/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-335, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_335: ImprovementProse = {
  summary: 'A child claim now carries `parent`, and the pair is enforced rather than remembered. `npm run plans:claim -- claim --plan handoff-child --mine <label> --parent handoff-parent` claims or re-affirms the parent for the same label before writing the child, and refuses when the parent belongs to another label. `touch` on the child refreshes both heartbeats, so a long child run cannot make the parent look abandoned; `release` on a parent with live children is refused, and `--with-children` releases the pair in one step. `verify:plans` checks every child claim against the parent’s claim and file: unclaimed, held by another label, finished, quiet, or part of a parent cycle each fail with the exact fix. The pure rule lives in `childClaimProblem`, so the tests cover the four refusals without touching the filesystem. Dogfooded on two throwaway plans: `held=6` while both were held, the parent release was refused, touching the child moved the parent’s heartbeat, deleting the parent claim failed the gate with both messages, and `--with-children` cleared the pair.',
  userIntent: 'Claims fixed the case where nobody had reserved a plan, but not the case where one chat splits a large project into a second handoff: the parent could be released or go quiet while its child was still open, so another chat could pick the same project up and collide with work already in flight. The owner asked that a chat which starts a secondary handoff keeps claiming the parent and the new file.',
  restorePlaybook: [
    'When a project needs a second file, claim the child with `--parent handoff-parent`; the command claims or re-affirms the parent for the same label and prints both.',
    'Run `touch` on the child, not only on the parent: it refreshes both heartbeats, which is what keeps the pair live through a long child run.',
    'Release the child when it finishes; release a parent only with `--with-children`, which takes the pair down together.',
    'If `verify:plans` reports a child whose parent is quiet, touch the child rather than the parent — one command fixes both.',
  ],
};
