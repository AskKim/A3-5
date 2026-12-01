/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-243, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_243: ImprovementProse = {
  summary: 'The improvement registry and its rationale module are the two largest lazily-imported chunks in the build - 685 KiB of prose for the ledger alone - and every installed device was precaching them on install even though only the developer panel reads them. `globIgnores` now excludes `**/improvement-registry-*.js` and `**/rationales-*.js` from the precache manifest, and `src/sw.ts` registers a CacheFirst route for exactly those two names in a `diagnostics-chunks` cache, so the first online open stores them and every later open works offline. Measured on the built output: precache 7,180 KiB / 143 entries to 6,421 KiB / 141 entries, a 759 KiB (10.6%) cut in what an install downloads, with the ledger still present in `dist/assets/` and still reachable. The accepted cost is the one IMP-088 recorded: a device that has never opened the developer panel cannot open it for the first time with no network at all. That is a developer surface, not a herd, an import or a restore, and the owner chose it knowingly. Nothing about the app itself changed offline: every chunk the livestock features reach is still precached.',
  userIntent: 'Owner instruction: keep the app running lean and pre-optimised in case it is ever exposed. The ledger is a developer-monitoring surface, not a livestock feature, and a slower first open of it is accepted. This reverses IMP-088, which had chosen install size over a first-offline-open edge.',
  restorePlaybook: [
    'Keep the exclusion and the CacheFirst route together: one without the other means either the install weight returns or the panel loses offline access entirely.',
    'Test the panel once online, then offline, before trusting either half; a first-ever offline open is expected to fail and is the accepted trade recorded here.',
    'If the ledger must be precached again, supersede this entry rather than editing the pattern quietly, and re-measure the precache budget in the same commit.',
  ],
};
