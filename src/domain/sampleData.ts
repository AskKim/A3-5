/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Exports the functions that build and clear the example sample herds for a new workspace.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Fills a new workspace with example animals so the app can be tried safely: deterministic multi-
 * species sample herds with 3- to 6-generation pedigrees, breedings, chores, locations, logs and
 * show rosters. CROSS-PLATFORM MIGRATION GUARDRAIL: 100% pure TypeScript with zero browser DOM
 * dependencies.
 */

// R10(a): the implementation lives in concern files under ./sampleData/. This barrel keeps the
// production exports and the public module path unchanged.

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
