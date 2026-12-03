/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-617, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_617: ImprovementProse = {
  summary:
    "The merge-integrity audit decides whether a merge dropped a file by asking git which paths changed, then probing each one with `<commit>:<path>` and `git diff -- <path>`. Those listings ran without `-z`, and git quotes a path containing non-ASCII bytes by default (`core.quotePath`): `src/gärd.ts` comes back as a C-quoted literal rather than the name on disk. The audit then asked about a file with that quoted name, which exists in no commit, so the path fell out of the candidate set and the arm reported nothing — silently. Observed at `e9e4b6d0` by running the suite's own revert shape against an accented name: `src/guard.ts` produced the drop report, `src/gärd.ts` produced `problems: []`. The repository has no non-ASCII paths today, so the miss was latent; it would have been silent for the species and breed-named files this app expects to hold. Every parsed diff (`unilateralChanges`, `notCarriedFrom`, the whole-tree `keptChanged`) now uses `-z` and splits on NUL, matching the paths `deletedPaths` and `ls-files` already returned.",
  userIntent:
    "A guard that cannot see a file because of how its name is spelled is worse than no guard: it reports a clean history it never actually read.",
  restorePlaybook: [
    "Re-prove: `npx vitest run src/domain/__tests__/mergeIntegrityAudit.test.ts` (7 tests); the seventh builds the revert on `src/gärd.ts` and expects the merge and the path in the report.",
    "Keep `-z` and NUL splitting on every `git diff --name-only` this audit parses: the paths it hands to `cat-file` and to `-- <path>` must be byte-exact, or the probe silently asks about nothing.",
    "Do not 'fix' quoting with `core.quotePath=false` in git config: that mutates the user's repository; `-z` is per-invocation and leaves git alone.",
    "The live gate is unchanged on this repository (no non-ASCII paths today); a red run here is a real loss.",
  ],
};
