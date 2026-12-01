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
};
