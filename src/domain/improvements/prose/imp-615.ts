/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-615, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_615: ImprovementProse = {
  summary:
    'The merge-integrity audit only looks at merges newer than `cutoff` in `scripts/merge-integrity.json`. When that id is not in the clone it skipped leg 2 with a note — legitimate in a shallow CI checkout, which is why the shallow branch above it exists, but also what happened in a full clone, where a committed id cannot be missing unless the setting is wrong. Observed at `3398de7b` in a throwaway full clone (`git rev-parse --is-shallow-repository` → `false`): `cutoff: \'deadbeef…\'` and `cutoff: \'not-a-sha\'` both produced `problems: []` with one skip note, so the gate exited 0 having audited no merge at all. That branch now pushes a problem naming the cutoff and the config file, because the only checkout entitled to skip is the shallow one, and it says so. Same family as IMP-614 (an unresolvable ref): the gate must never answer clean when it could not look.',
  userIntent:
    'A settings mistake must not look like a clean history: otherwise the run that thinks it proved main proved nothing, and the loss it was meant to catch stays invisible.',
  restorePlaybook: [
    'Re-prove: `npx vitest run src/domain/__tests__/mergeIntegrityAudit.test.ts` (5 tests); the fifth builds a full clone, passes a bogus cutoff and expects a problem naming it and the config path, with no SKIP note.',
    'Keep the shallow branch above this one: a shallow checkout is the only case where a missing cutoff is expected, and it must keep skipping (the tree leg still runs there).',
    'On this repository the real cutoff resolves, so the live gate prints the unchanged PASS line; a red run after this change means a genuine loss or a bad config, not new strictness.',
    'Still open by design and untouched: widening the audit to files both sides changed, and naming a failed `git rev-list` (no run has produced one; add it with a witness rather than by guess).',
  ],
};
