/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-191, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_191: ImprovementProse = {
  summary: 'Track B now opens with its scope: committed content only — source, tests, fixtures, the seeded `src/domain/sampleData.ts`, scripts, configs, docs, prompts, release notes, the notices file and commit messages — and explicitly excludes anything a person enters or imports at runtime. It names the boundary as committed versus entered and forbids scrubbing, masking, rejecting or making-optional a field to satisfy the check, and forbids weakening a schema, importer or exporter for it, so a later audit cannot "fix" a finding by narrowing what a user is allowed to record. A pass over the current tree found no personal email addresses, no real street or city/state data, a sample dataset built from fictional rabbitry and farm names with animal names only, and phone numbers confined to synthetic 555 ranges plus public feed-manufacturer hotlines.',
  userIntent: 'The hygiene rules never said what they applied to, so the honest reading was "all data" — wrong in both directions: it left the shipped sample dataset unexamined as data, and it implied a breeder\'s own records were a problem, when holding their real names, addresses and phone numbers is the whole point of the app.',
  restorePlaybook: [
    'The scope paragraph is what stops a future agent from satisfying the check by making breeder fields optional or stripping real values out of an imported file. Those are regressions, not fixes.',
    'A future automated scan may read committed paths only. Anything that opens a user database, an exported backup or a runtime store is out of bounds.',
    'The shipped sample dataset stays fictional: named rabbitries, farms and animals that do not exist, never a real breeder\'s records with the names swapped.',
  ],
};
