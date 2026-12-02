/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-503, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_503: ImprovementProse = {
  summary:
    "`activeDataFrom` now lives in `src/components/__tests__/activeSpeciesDataFixture.ts` and derives the whole `ActiveSpeciesData` from a workspace snapshot: the species profile by name, its animals split into active and archived, the herd map, empty photo/conflict/COI maps, species-filtered cages, breedings, tasks, care logs and shows, and every other collection with the same `?? []` fallbacks. Eight suites dropped their identical local copy and six inline literals now call it, most of them after building a snapshot with `makeEmptySnapshot`. Every fixture object is byte-for-byte what the copy produced, and the fourteen suites pass with no assertion touched.",
  userIntent:
    "Keep the per-species test view in one place, so a change to `ActiveSpeciesData` cannot leave ten drifting fixtures that compile but quietly disagree.",
  restorePlaybook: [
    'The builder is species-scoped on purpose: `ActiveSpeciesData` describes one species, so animals and the species-owned collections are filtered by profile name. A suite that needs every animal passes a snapshot whose animals are all that species.',
    '`overrides` merges last, which is how the CRM suites keep their own `overrides` spread and how a test patches a single field without rebuilding the object.',
    'The six inline suites build a snapshot first (`makeEmptySnapshot({ speciesProfiles: [profile], animals, … })`) so they use the same derivation as the snapshot-backed suites; do not reintroduce a literal.',
  ],
};
