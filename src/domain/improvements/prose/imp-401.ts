/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-401, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_401: ImprovementProse = {
  summary:
    'A hand-written `{ id, species }` record merged into the workspace cleanly: the inspector reported "0 dup · 0 sex · 0 health", the receipt said "+1 added", the herd count rose, and the row surfaced as "Unnamed" with no sex and no birth date. The merge branch of `installImportedSnapshot` now partitions the incoming animals through `importedAnimalCompleteness`: a record must carry a name or a tattoo, and the anonymous ones are left out before `mergeWorkspaceSnapshots` sees them. The count comes back in one sentence — "N imported records skipped: each needs a name or a tattoo before it can join the herd" — folded into the same alert the conflict flags use, so the toast explains the difference between the file and the herd instead of leaving it to be discovered. Sex, birth date, breed and genotype stay optional: a named draft is a record a breeder can open and finish, which is why the gate asks only for identity.',
  userIntent:
    'A third-party or hand-edited JSON file should not be able to inflate the herd with rows nobody can identify. The audit reached this by merging a two-field record and watching it appear as "Unnamed"; the fix had to reject that record while still accepting the unnamed-but-tagged animals real spreadsheets contain.',
  restorePlaybook: [
    'Keep the name-or-tattoo rule in `importedAnimalCompleteness.ts` rather than inlining a check in the controller: the tester, the importer and the toast all read it, and a duplicated rule is how the importer and its message drift apart.',
    'Do not extend the gate to sex or birth date without measuring what real HerdBoss and CSV exports carry — those fields are genuinely blank in farm spreadsheets, and rejecting on them would drop records the audit never complained about.',
    'The replace path intentionally still installs what the file says: a restore is meant to reproduce the file, and the safety snapshot is the escape hatch there.',
  ],
};