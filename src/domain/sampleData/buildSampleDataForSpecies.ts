/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the example herd for one species: animals, cages, breedings, chores, logs and a show.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds the complete sample herd bundle for one species: animals, cages, breedings, tasks and logs.
 */

import type { SpeciesProfile } from '../models';
import type { SpeciesSeedBundle } from './sampleAncestors';
import { buildSampleSpeciesHerd } from './buildSampleDataForSpeciesHerd';
import { buildSampleSpeciesRecords } from './buildSampleDataForSpeciesRecords';

/**
 * Builds a complete 3-generation sample herd, cages, active breeding, cascaded Master Task List
 * chores, weight/show care logs, and upcoming show for any predefined or custom species.
 */
export function buildSampleDataForSpecies(
  speciesName: string,
  speciesProfileOverride?: SpeciesProfile,
  referenceTodayIso?: string
): SpeciesSeedBundle | null {
  return buildSampleSpeciesRecords(
    buildSampleSpeciesHerd(speciesName, speciesProfileOverride, referenceTodayIso)
  );
}
