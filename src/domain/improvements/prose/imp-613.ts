/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-613, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_613: ImprovementProse = {
  summary:
    "The previous sweep found that a landing merge had silently reverted the calendar-code guard: the merge kept main's pre-fix copy of `src/domain/calendarImportSettings.ts` with no conflict, and the fix was gone from `main` until it was noticed by hand. `verify:merge-integrity` has an arm for exactly that shape (a file changed on one side only, which the merge kept at the other side's copy), but the arm had never been exercised by a test: it lived in a script that reads its config and calls `process.exit` at module scope, so nothing could import a single leg and a refactor could disarm it while the gate kept printing PASS. The analysis now lives in `scripts/lib/merge-integrity.ts` and `src/domain/__tests__/mergeIntegrityAudit.test.ts` builds the revert in a throwaway git repository: a branch that lands the fix, a `main` that only adds an unrelated file, and a merge that keeps `main`'s copy. The test asserts the gate names the merge and the path, that the same merge is clean once an `allowedDrops` entry names the path (and that the entry does not read as stale), and that a merge carrying the fix stays quiet. The CLI is unchanged: same text, same exit code, and the real audit still passes on this tree.",
  userIntent:
    'A repair lands, a later merge quietly brings back the old file, and nobody notices until a keeper hits the bug again — the gate that exists for this must be provable, not merely present.',
  restorePlaybook: [
    'Re-prove the arm: `npx vitest run src/domain/__tests__/mergeIntegrityAudit.test.ts` (3 tests), which builds the fix/merge/revert shape with real git and asserts the problem text.',
    'Keep the analysis importable: the CLI in `scripts/verify-merge-integrity.ts` must stay a thin wrapper (config, ref, printing, exit). If the legs move back into it, the test loses its subject.',
    'Do not widen the arm to files both sides changed without a decision: measured on this history that would flag 219 keeps per sweep, most of them deliberate, so it needs an exemption story first.',
    'The gate’s own contract is unchanged: it still exits 1 with a named cause and prints the same PASS line; a red run after this change is a real loss, not a new rule.',
  ],
};
