/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-456, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_456: ImprovementProse = {
  summary:
    'Twelve exported names that nothing imported are gone: two wiring helpers, one import field list, one route alias, three generic sync types, one sanitizer, one counter allocator, one offline-mode predicate and one test-only tuple. Each was verified single-reference (its own declaration) across `src/`, `scripts/` and the test tree first. `AppProps` stays exported: dropping its `export` would re-pin the boot lock and another entry pins that hash, so it is a separate slice. `isRouteLandingPath` was kept — the service worker imports it.',
  userIntent:
    'Keep the public surface honest: an export nothing calls reads as supported API, and the next agent may build on it instead of deleting it.',
  restorePlaybook: [
    'Nothing to restore for users: every removed symbol had zero callers. If a future change needs one, re-add it at its site and give it a caller in the same commit.',
    '`npm run lint` (tsc) is the check that proves no call site was missed; `npm run verify:improvements` proves this entry matches the registry.',
  ],
};
