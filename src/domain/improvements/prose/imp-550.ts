/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-550, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_550: ImprovementProse = {
  summary:
    '`src/domain/importers/herdBossImporter.ts` was 2,652 lines doing four jobs at once: it described the HerdBoss platform to the import hub, it indexed a multi-ZIP export into one run state (including the image queue and its photo-resolution closures), it held ten stateless helpers, and it carried four pass bodies that materialise animals, lineage, care records and photos. The stateless half is now `src/domain/importers/herdBossNormalization.ts` (810 lines): the normalized table shape, the species synonym table, the custom-species defaults, deterministic entity ids, species display names, species resolution, sex and status parsing, delimited/JSON table building, column picking, table classification and missing-profile creation. The four passes are `src/domain/importers/herdBossTables.ts` (1,438 lines): `importPrimaryTables` (cages and animals), `resolveSireDamReferences`, `importSecondaryRecords` (weights, treatments, notes, breedings, shows and the other side tables) and `stagePhotosAndFinishImport` (photo staging plus the QA column report). Each still takes the same run state and mutates it in the same order. `herdBossImporter.ts` is 490 lines: the `HerdBossImporter` descriptor, `prepareHerdBossImport` with every image-map closure, and `runHerdBossImport`. Everything was moved verbatim — same column candidate lists, same status precedence, same unit conversions, same warning strings. Four scripted imports (a five-row CSV covering statuses, sexes, genotypes, rufus and unit-suffixed weights; a JSON export with broken rows and every side-table family; a malformed JSON; and an empty input list) produce byte-identical previews between a worktree at c57f8683 and the new tree: 16,871 bytes over the four JSON files, SHA-256 `90cf0b6c…` over the concatenated outputs, with the clock frozen and `crypto.randomUUID` seeded, and nothing normalised. `herdBossNormalization.test.ts` (6 tests) and `herdBossTables.test.ts` (4 tests) cover the two modules directly, and the four pre-existing HerdBoss suites pass unchanged (44 tests across the six files).',
  userIntent:
    'Let someone read or change one import pass without scrolling past a species synonym table and a sex parser, with no change to a single imported animal, care log or diagnostic line.',
  restorePlaybook: [
    'The state is the seam: `prepareHerdBossImport` builds one run state and the four passes take it as their only argument. `herdBossTables.ts` imports its type (`HerdBossImportRunState`) type-only from the importer, so the two modules have no runtime cycle to break; the one runtime import is the `HerdBossImporter` descriptor the QA report quotes.',
    'Order is behaviour: `runHerdBossImport` calls the passes in the original sequence (primary tables, lineage resolution, secondary records, photos and finish) because each pass reads what the previous one indexed.',
    'The stateless module must stay stateless — it may not import the run state — or the two halves become one again. `verify:naming` and this entry\'s invariants enforce that.',
    'Re-run the four-case comparison against c57f8683 before touching a column candidate, a weight unit or a status mapping; freeze the clock and seed `crypto.randomUUID`, or every run diverges on generated ids for reasons unrelated to the change.',
  ],
};
