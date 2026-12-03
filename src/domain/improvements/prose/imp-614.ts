/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-614, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_614: ImprovementProse = {
  summary:
    'When the merge-integrity analysis moved into `scripts/lib/merge-integrity.ts`, the ref it audits became a parameter. The original script resolved it itself (`git rev-parse --verify <ref>^{commit}`) and could therefore never be asked about a ref that did not exist; the module accepted any string, ran `git rev-list --merges <ref> ^<cutoff>`, got nothing back and returned an empty result. Observed in a throwaway repository at `af3a2caf`: `ref: \'no-such-ref\'` and a 40-hex id that is not an object both produced `problems: []` and `notes: []` — a clean audit over zero merges, from the gate whose whole purpose is to notice work that vanished silently. The module now resolves the ref before leg 2 and pushes a named `SKIP` note when it does not, in the same shape as the existing shallow-clone and missing-cutoff skips, so a caller (or a test) can tell an audited tree from an unauditable one. The CLI is unchanged and still prints the same PASS line on this tree.',
  userIntent:
    'A gate that answers "clean" when it audited nothing is worse than a red gate: it teaches the next run to trust a silence it never earned.',
  restorePlaybook: [
    'Re-prove: `npx vitest run src/domain/__tests__/mergeIntegrityAudit.test.ts` (4 tests); the fourth passes `ref: \'no-such-ref\'` and expects a note naming it.',
    'Keep the check before leg 2 and keep it a note, not a problem: an unauditable ref is unreported work, and the tree leg above it still fails on a genuinely missing path.',
    'If the ref resolution is ever moved back into the CLI, the test loses its subject — the module must keep validating what it is handed.',
    'Same class, still open by design: a failed `git rev-list` is not yet named. It was left alone because no run has produced one; add it with a witness rather than by guess.',
  ],
};
