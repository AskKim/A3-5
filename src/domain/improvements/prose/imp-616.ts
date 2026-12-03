/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-616, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_616: ImprovementProse = {
  summary:
    'The merge-integrity audit reads merges from `cutoff` up to the ref it is given, and keeps a list of `allowedDrops` entries that excuse specific losses. Imp-615 taught it to fail when the cutoff does not resolve, but not to ask whether the cutoff is an ancestor of the ref. Auditing a ref older than the cutoff made `git rev-list --merges <ref> ^<cutoff>` empty, so no entry was ever marked used and the stale check fired: observed at `21b074ae` in a throwaway repo, `problems` was `stale allowedDrops entry: 8210618b… is not a merge in the audited range` for an entry that was perfectly valid for the configured cutoff. The advice printed with it — remove the entry — would delete a live exemption and re-arm the exact loss it records, so the misdiagnosis was worse than the missing audit. The module now asks `git merge-base --is-ancestor <cutoff> <ref>` before reading the range and, when that fails, pushes a named SKIP note saying no range can be read and no entry is stale.',
  userIntent:
    'A guard that answers a question you did not ask, with advice that removes the guard, is more dangerous than one that says it cannot answer.',
  restorePlaybook: [
    'Re-prove: `npx vitest run src/domain/__tests__/mergeIntegrityAudit.test.ts` (6 tests); the sixth audits a ref before the cutoff with an allowedDrops entry and expects no problems plus an `ancestor` note.',
    'Keep the ancestry check before the range: without it the empty range reaches the stale-entry pass, which is what produced the harmful advice.',
    'The live gate is unchanged on this repository (the cutoff is an ancestor of HEAD) — a red run here is a real loss, not the new guard.',
    'Probed and not defects: empty/whitespace cutoffs already fail as configuration problems; short shas and annotated tags resolve and range correctly; HEAD is preferred over FETCH_HEAD in the CLI.',
  ],
};
