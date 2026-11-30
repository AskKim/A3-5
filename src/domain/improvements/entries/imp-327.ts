/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The audit backlog said about 155 exports were dead. The real count was higher, so
 * the thirteen modules holding the most of them stopped exporting what nothing outside them named.
 * PART 2 — FOR AI / DEVELOPERS: IMP-327. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_327: ImprovementEntry = {
  id: 'IMP-327',
  claimToken: '520baefc-19eb-4cb9-8bba-f15916975418',
  title: 'Unused Exports Dropped From the Thirteen Modules That Held the Most',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The audit backlog claimed roughly 155 dead exports. That number was never measured, so the first job was to count them: an export whose name appears in no other module of `src/` or `scripts/`, and which no `export *` barrel re-exports, is dead weight on a public surface that nothing can keep honest.',
  summary:
    'Re-measured instead of trusting the claim, then fixed the worst of it in one slice. A script parsed every non-test module under `src/`, collected each top-level exported identifier, and searched every other file in `src/`, `scripts/` and `vite.config.ts` for that name; it also resolved the `export *` barrel closure so a name reachable only through a barrel was not counted. The result was 2,732 exports across 298 modules, of which 587 had no reference anywhere else; 112 of those sat behind one of the 70 star-exported modules, leaving 475 names in 152 modules that were genuinely unreachable from outside. This entry covers the thirteen modules holding eight or more of them — `cloudAppFolderSync`, `geneticsEngine`, `useTaskCalendarActions`, `alerts`, `healthReference`, `pedigreeBridge`, `breedingCalendar`, `pedigreeAnalytics`, `useShowAndFeedActions`, `opfsStorage`, `pedigreeAppWiring`, `developmentGuardrails`, `growthAnalytics` — where 131 of their 133 names lost the `export` keyword and kept the declaration, so the code and its behaviour are untouched. The other 344 names, plus the 57 modules no test names at all, stay measured and unclaimed rather than quietly deleted.',
  files: [
    'src/domain/cloudAppFolderSync.ts',
    'src/domain/geneticsEngine.ts',
    'src/domain/alerts.ts',
    'src/domain/healthReference.ts',
    'src/domain/native/pedigreeBridge.ts',
    'src/domain/breedingCalendar.ts',
    'src/domain/pedigreeAnalytics.ts',
    'src/domain/developmentGuardrails.ts',
    'src/domain/growthAnalytics.ts',
    'src/domain/improvements/entries/imp-323.ts',
    'src/domain/improvements/entries/index.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/cloudAppFolderSync.ts',
      requiredSubstrings: ['const DEFAULT_CLOUD_ROLLING_RETENTION_COUNT'],
      forbiddenSubstrings: [
        'export const DEFAULT_CLOUD_ROLLING_RETENTION_COUNT',
        'export const CLOUD_DELTA_FILE_PREFIX',
      ],
      rationale:
        'These constants are read only inside their module; re-exporting them puts a knob back on the API that nothing turns.',
    },
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: ['interface LocusDefinition'],
      forbiddenSubstrings: ['export interface LocusDefinition', 'export interface InheritanceMode'],
      rationale:
        'A local type explains the module; an exported one promises other layers may depend on it.',
    },
  ],
  restorePlaybook: [
    'Re-run the measurement before trusting any dead-export count: parse exported identifiers, search every other file for the name, and subtract the names reachable through an `export *` barrel.',
    'Drop the `export` keyword and keep the declaration; deleting the code is a separate decision that needs its own evidence that the value is unused, not merely unexported.',
    'A name that becomes needed again is exported again in the change that needs it, not pre-emptively.',
  ],
};
