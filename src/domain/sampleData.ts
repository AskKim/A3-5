/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fills a new workspace with example animals, so the app can be tried out safely.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Species Sample Herd & Lineage Seeder.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM dependencies.
 *
 * Provides authentic 3- to 6-generation pedigree trees (with ~half of active animals having a
 * complete 6-generation pedigree backed by archived/inactive foundation ancestors), active breedings,
 * cascaded Master Task List chores, cage/pen locations, weight/leg logs, and show rosters for ALL
 * predefined species—led by an ARBA-standard New Zealand Red rabbitry.
 *
 * Each species carries three breed groups — its primary breed, a second breed and a crossbred
 * (`Breed A × Breed B`) pair — so breed views, crossbred records and a deliberately linebred animal
 * (the same ancestors appear twice) can be tested with no hand-editing. Two litter records ship per
 * species: one `Weaned` litter behind the two 95-day-old juniors, and one `Born` litter that has not
 * yet been turned into animal rows, so "add offspring from litter" can be tried on real data.
 */

// R10(a): the implementation lives in concern files under ./sampleData/. This barrel keeps every
// existing export and the public module path unchanged.

export {
  countAllSpeciesRecords,
  countSpeciesNonTestingRecords,
  buildSampleSpeciesMemo,
  countSpeciesTestingRecords,
  isSampleTestingId,
} from './models';

export {
  purgeSpeciesTestingDataPure,
  purgeSpeciesNonTestingDataPure,
  purgeAllSpeciesRecordsPure,
  purgeAllSampleDataPure,
  purgeImportedSpeciesSamplesPure,
} from './sampleDataPurge';

export { filterSampleBundleForReload } from './sampleData/filterSampleBundleForReload';
export { buildSampleDataForSpecies } from './sampleData/buildSampleDataForSpecies';
export { buildFullPredefinedSampleSnapshot } from './sampleData/buildFullPredefinedSampleSnapshot';
