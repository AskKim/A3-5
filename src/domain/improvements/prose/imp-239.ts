/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-239, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_239: ImprovementProse = {
  summary: 'Adds `herdBossMergePreview.test.ts` (7 cases). The merge case seeds a barn animal with tag PD1 and imports a row that renames it, flips its sex and moves its weight: the preview matches by tag, keeps `hb-animal-rabbit-pd1` as the only animal, and reports one conflict naming `name`, `sex` and `weightGrams` while the display strings carry both sides. The agreeing case proves a re-import of identical data produces no conflict at all. `appendDeferredImageFilenamesToNotes` is followed end to end: seven staged photos become `Original HerdBoss photo files (7): p0.jpg, … (+2 more)`, five shown and the rest counted. Then the vocabulary: `wether` and `spayed` become Male/Female with a `Recorded sex/status in HerdBoss:` note, `bull` and `heifer` become plain Male/Female, `junior`/`ref`/`dead`/`sold`/blank map to Junior/Retired/Deceased/Sold/Active, `goats.csv` names the species from the file name, and `BOVINE` resolves to the Cattle preset while `Silver Fox` keeps its typed capitalization. Finally the dead ends: a lone `.xlsx` warns about binary spreadsheets, photos with no table warn about the missing data ZIP, and an unrecognised table warns that nothing matched. `herdBossImporter.ts` goes 81.62% to 85.61% statements (108 uncovered), 67.75% to 71.57% branches, 74.19% to 79.03% functions, 86.76% to 90.67% lines; domain rises to 87.63/73.02/86.78/90.13 and the totals to 70.37/60.45/60.42/72.12 over 1,614 tests, so no floor moved this time. One fixture correction is worth keeping: an existing animal cannot store `Doe` in `sex` — that field is the canonical `BiologicalSex` — and an untyped fixture made the importer report a phantom sex conflict, so the seeded animal stores `Female` and the archive row still says `Doe`.',
  userIntent: 'Every other HerdBoss suite imports into an empty barn. The path that actually runs for a breeder who re-exports and re-imports is the merge preview: the importer must recognise the animal already in the barn, keep its id instead of duplicating it, and show every field the two disagree about before the commit. That path, the castration and status words a breeder types, the species it infers from a file name, and the three warnings that say what an archive was missing had no tests.',
  restorePlaybook: [
    'An existing animal stores canonical values: `sex` is `BiologicalSex`, and a fixture that stores the raw archive word (`Doe`) makes the importer report a conflict that the real barn would never have.',
    'Conflicts come from `buildAnimalContradictions` in `conflictResolver.ts`, keyed by the importer as `{ animalId, matchedBy, existingAnimal, incomingAnimal, contradictions }`; `matchedBy` carries the column family that matched (`Tag / Tattoo` here).',
    'The photo note shows five filenames and appends `(+N more)` for the rest, in staged order; it is opt-in through `appendDeferredImageFilenamesToNotes`.',
    'The three warnings are exclusive: binary-only archives get the spreadsheet message, media without tables get the companion-ZIP message, and anything else that matched nothing gets the inspect-manifest message.',
  ],
};
