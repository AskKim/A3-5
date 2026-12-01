/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-238, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_238: ImprovementProse = {
  summary: 'Adds `herdBossPhotoStaging.test.ts` (8 cases) and fixes the shared-photo defect. The suite pins the resolution order callers depend on — an exact path, a shortened manifest path resolved as a suffix (`1/front.jpg` resolving to `export/photos/1/front.jpg`), a folder token matching an animal with no manifest at all, and an inline multi-token `Photo` column where the first token becomes primary — and pins the honest counters for everything that could not be placed: a manifest reference with no file in the archive, an inline reference that matches nothing, an unmatched orphan image, a non-image attachment counted as deferred media with the sample list capped at six, and the warning that a companion Photos `.ZIP` is missing when only references arrived. The fix is a new `claimedByOtherAnimal` guard in `resolveImageEntry`: each stage (exact, suffix, basename) skips an image another animal already claimed, and both call sites pass the animal id. The regression case asserts the two animals end up with their own folder file and that no path is staged twice. `herdBossImporter.ts` goes 70.27% to 81.62% statements (220 to 138 uncovered), 57.65% to 67.75% branches, 66.10% to 74.19% functions, 74.62% to 86.76% lines across the full suite. Domain rises to 87.45/72.86/86.65/89.95, so its floors move in the same commit to 86/71/85/88 (was 85/70/84/87); the totals are 70.31/60.39/60.39/72.07 over 186 files and 1,607 tests. Two expectations were corrected against measured behaviour rather than the code: a lone folder-matched photo does become primary, and deferred samples list non-image attachments first because they are collected while walking the archive. The id moved twice: this slice was first written as IMP-230 and then IMP-233, but the breeding-logger and health-coverage entries reached main first each time, so it lands as the remote maximum plus one.',
  userIntent: 'Photos are the part of an import a breeder sees immediately, and the HerdBoss staging path — manifest rows, inline `Photo` columns, folder tokens, suffix matching, deferred attachments — was the last large uncovered block in `src/domain/importers/herdBossImporter.ts`. Probing it before asserting anything turned up a real defect: when two animals referenced a filename that exists in more than one archive folder (`front.jpg` under `exports/PD1/` and under `exports/TP2/`), the resolver handed the same file to both, so the second animal had the first animal picture as its primary photo. A wrong photo on a pedigree record is worse than a missing one.',
  restorePlaybook: [
    'Probe the importer before asserting: a lone photo becomes primary even when the folder match did not ask for it, and deferred sample names list non-image attachments before orphan images because attachments are collected during the archive walk.',
    'The resolution order is exact path, then suffix path, then basename with hint tokens. A shared basename is only safe because `claimedByOtherAnimal` excludes entries another animal took; do not remove that filter to make a match succeed, or the wrong photo returns.',
    'A `Photo` column splits on `;`, `|`, newlines and commas that precede a filename-looking token; the first token of a primary column is the one that gets `isPrimary`.',
    'The importer never parses workbooks: binary spreadsheets are refused and pointed at the universal importer, so an `.xlsx` case belongs in that importer suite, not here.',
  ],
};
