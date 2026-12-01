/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-130, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_130: ImprovementProse = {
  summary: '`findLedgerOptInViolations` in `src/domain/promptRegistry.ts` reports any entry that sets a ledger field without all three opt-in fields (`decidedOn`, `version`, `commitShaOrTag`), and any `status: superseded` entry that does not name its replacement in `supersededBy`; `npm run verify:prompts` fails with the missing field names. Entries with no ledger fields stay legacy and pass, so the older prompt entries are untouched.',
  userIntent: 'An entry that set `decidedOn` but not `version` or `commitShaOrTag` rendered as a legacy `### PRM-` block with no failure, so a change could look logged while only part of it was.',
  restorePlaybook: [
    'Keep `findLedgerOptInViolations` called from `scripts/verify-prompts.ts` and in its pass condition, not just imported.',
    'Log a prompt version with all three opt-in fields, or with none at all.',
  ],
};
