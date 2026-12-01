/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-327, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_327: ImprovementProse = {
  summary: 'Re-measured instead of trusting the claim, then fixed the worst of it in one slice. A script parsed every non-test module under `src/`, collected each top-level exported identifier, and searched every other file in `src/`, `scripts/` and `vite.config.ts` for that name; it also resolved the `export *` barrel closure so a name reachable only through a barrel was not counted. The result was 2,732 exports across 298 modules, of which 587 had no reference anywhere else; 112 of those sat behind one of the 70 star-exported modules, leaving 475 names in 152 modules that were genuinely unreachable from outside. This entry covers the thirteen modules holding eight or more of them — `cloudAppFolderSync`, `geneticsEngine`, `useTaskCalendarActions`, `alerts`, `healthReference`, `pedigreeBridge`, `breedingCalendar`, `pedigreeAnalytics`, `useShowAndFeedActions`, `opfsStorage`, `pedigreeAppWiring`, `developmentGuardrails`, `growthAnalytics` — where 131 of their 133 names lost the `export` keyword and kept the declaration, so the code and its behaviour are untouched. The other 344 names, plus the 57 modules no test names at all, stay measured and unclaimed rather than quietly deleted.',
  userIntent: 'The audit backlog claimed roughly 155 dead exports. That number was never measured, so the first job was to count them: an export whose name appears in no other module of `src/` or `scripts/`, and which no `export *` barrel re-exports, is dead weight on a public surface that nothing can keep honest.',
  restorePlaybook: [
    'Re-run the measurement before trusting any dead-export count: parse exported identifiers, search every other file for the name, and subtract the names reachable through an `export *` barrel.',
    'Drop the `export` keyword and keep the declaration; deleting the code is a separate decision that needs its own evidence that the value is unused, not merely unexported.',
    'A name that becomes needed again is exported again in the change that needs it, not pre-emptively.',
  ],
};
