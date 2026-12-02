/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The HerdBoss importer is now three files — the platform entry and run-state builder, the pure vocabulary, and the three ordered import passes — and an import produces exactly the same preview, records and report as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-550, the `src/domain/importers/herdBossImporter.ts` slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-550.json`.
 *
 * `herdBossImporter.ts` mixed a platform descriptor, a run-state builder with its image-queue
 * closures, ten stateless helpers and four pass bodies. `src/domain/importers/herdBossNormalization.ts`
 * (810 lines) now holds the normalized table shape, the species synonyms and custom-species defaults,
 * and the pure helpers (`deterministicEntityId`, `formatCustomSpeciesDisplayName`,
 * `normalizeSpeciesName`, `parseHerdBossSex`, `parseHerdBossAnimalStatus`,
 * `buildNormalizedTablesFromEntry`, `pickCell`, `hasAnyColumn`, `classifyHerdBossTable`,
 * `createMissingSpeciesProfile`). `src/domain/importers/herdBossTables.ts` (1,438 lines) holds
 * `importPrimaryTables`, `resolveSireDamReferences`, `importSecondaryRecords` and
 * `stagePhotosAndFinishImport`, each still taking the run state. The importer went 2,652 → 490 lines
 * with the `HerdBossImporter` entry, `prepareHerdBossImport` and `runHerdBossImport` untouched.
 */
import type { ImprovementEntry } from '../types';

export const IMP_550: ImprovementEntry = {
  id: 'IMP-550',
  claimToken: '7892ba0e-57e6-457b-91cc-0f9af680b52d',
  title: 'The HerdBoss Importer Is Its Entry, Its Vocabulary And Its Three Passes',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/importers/herdBossImporter.ts',
    'src/domain/importers/herdBossNormalization.ts',
    'src/domain/importers/herdBossTables.ts',
    'src/domain/__tests__/herdBossNormalization.test.ts',
    'src/domain/__tests__/herdBossTables.test.ts',
    'src/domain/improvements/entries/imp-550.ts',
    'src/domain/improvements/prose/imp-550.ts',
    'src/domain/improvements/claims/IMP-550.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/importers/herdBossImporter.ts',
      requiredSubstrings: ["from './herdBossNormalization'", "from './herdBossTables'", 'export const HerdBossImporter'],
      forbiddenSubstrings: ['function importPrimaryTables('],
    },
    {
      filePath: 'src/domain/importers/herdBossNormalization.ts',
      requiredSubstrings: ['export function classifyHerdBossTable(', 'export function buildNormalizedTablesFromEntry('],
      forbiddenSubstrings: ['HerdBossImportRunState'],
    },
    {
      filePath: 'src/domain/importers/herdBossTables.ts',
      requiredSubstrings: ['export function importPrimaryTables(', 'export function stagePhotosAndFinishImport('],
    },
  ],
};
